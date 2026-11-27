import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface CandidateExperience {
  id: string;
  title: string;
  shortTagline: string;
  category: string;
  city: string;
  location: string;
  venueName: string;
  distance: number;
  price: number;
  rating: number;
  date: string;
  time: string;
  duration: string;
  experienceType: string;
  suitableFor: string[];
  popularity: number;
  status?: string;
}

interface RecommendRequestBody {
  city?: string;
  date?: string;
  budget?: number;
  groupSize?: number;
  interests?: string[];
  occasion?: string;
  preferredTime?: string;
  indoorOutdoor?: string;
  experiences?: CandidateExperience[];
}

interface ItineraryStop {
  order: number;
  timeSlot: string;
  experienceId: string;
  whyRecommended: string;
  suggestedTiming: string;
}

interface GeneratedItinerary {
  title: string;
  summary: string;
  stops: ItineraryStop[];
  estimatedCostPerPerson: number;
  totalEstimatedGroupBudget: number;
  travelConsiderations: string[];
  alternativeIds: string[];
}

function sanitizeString(value: unknown, maxLength = 120): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function sanitizeExperiences(raw: unknown): CandidateExperience[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 60)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: sanitizeString(item.id, 80),
      title: sanitizeString(item.title, 140),
      shortTagline: sanitizeString(item.shortTagline, 200),
      category: sanitizeString(item.category, 60),
      city: sanitizeString(item.city, 60),
      location: sanitizeString(item.location, 80),
      venueName: sanitizeString(item.venueName, 100),
      distance: Number.isFinite(Number(item.distance)) ? Number(item.distance) : 5,
      price: Number.isFinite(Number(item.price)) ? Math.max(0, Number(item.price)) : 500,
      rating: Number.isFinite(Number(item.rating)) ? Number(item.rating) : 4.5,
      date: sanitizeString(item.date, 40),
      time: sanitizeString(item.time, 30),
      duration: sanitizeString(item.duration, 30),
      experienceType: sanitizeString(item.experienceType, 30),
      suitableFor: Array.isArray(item.suitableFor)
        ? item.suitableFor.map((s) => sanitizeString(s, 30)).filter(Boolean)
        : [],
      popularity: Number.isFinite(Number(item.popularity)) ? Number(item.popularity) : 80,
      status: sanitizeString(item.status, 30) || 'Available',
    }))
    .filter((exp) => exp.id && exp.title && exp.status !== 'Paused' && exp.status !== 'Sold Out');
}

function scoreCandidate(
  exp: CandidateExperience,
  prefs: {
    city: string;
    budget: number;
    interests: string[];
    occasion: string;
    indoorOutdoor: string;
    preferredTime: string;
  }
): number {
  let score = exp.popularity * 0.4 + exp.rating * 10;

  if (prefs.city && prefs.city !== 'All' && exp.city.toLowerCase() === prefs.city.toLowerCase()) {
    score += 45;
  }
  if (prefs.interests.some((i) => i.toLowerCase() === exp.category.toLowerCase())) {
    score += 32;
  }
  if (exp.price <= prefs.budget) {
    score += 22;
  } else if (exp.price <= prefs.budget * 1.25) {
    score += 8;
  } else {
    score -= 12;
  }

  const io = prefs.indoorOutdoor.toLowerCase();
  if (io === 'outdoor' && exp.experienceType.toLowerCase() === 'outdoor') score += 16;
  if (io === 'indoor' && ['indoor', 'live event', 'hands-on'].includes(exp.experienceType.toLowerCase())) {
    score += 16;
  }

  const occ = prefs.occasion.toLowerCase();
  if (occ.includes('date') || occ.includes('couple') || occ.includes('anniversary')) {
    if (exp.suitableFor.some((s) => s.toLowerCase() === 'couple')) score += 18;
  } else if (occ.includes('friend') || occ.includes('hangout') || occ.includes('birthday')) {
    if (exp.suitableFor.some((s) => s.toLowerCase() === 'friends')) score += 18;
  } else if (occ.includes('family')) {
    if (exp.suitableFor.some((s) => s.toLowerCase() === 'family')) score += 18;
  } else if (occ.includes('solo')) {
    if (exp.suitableFor.some((s) => s.toLowerCase() === 'solo')) score += 18;
  }

  const timePref = prefs.preferredTime.toLowerCase();
  const expTime = exp.time.toLowerCase();
  if (timePref === 'morning' && expTime.includes('am')) score += 12;
  if (timePref === 'evening' && expTime.includes('pm')) score += 10;

  return score;
}

function inferSlot(time: string, index: number): string {
  const lower = time.toLowerCase();
  if (lower.includes('am')) return 'Morning';
  const hourMatch = lower.match(/^(\d+)/);
  const hour = hourMatch ? Number(hourMatch[1]) : 18;
  if (lower.includes('pm') && hour >= 12 && hour < 5) return 'Afternoon';
  if (lower.includes('pm') && hour >= 1 && hour < 5) return 'Afternoon';
  if (index === 0) return 'Afternoon';
  return 'Evening';
}

function buildLocalFallbackItinerary(
  candidates: CandidateExperience[],
  prefs: {
    city: string;
    date: string;
    budget: number;
    groupSize: number;
    interests: string[];
    occasion: string;
    preferredTime: string;
    indoorOutdoor: string;
  }
): GeneratedItinerary {
  const inCity =
    prefs.city && prefs.city !== 'All'
      ? candidates.filter((c) => c.city.toLowerCase() === prefs.city.toLowerCase())
      : candidates;
  const pool = inCity.length >= 2 ? inCity : candidates;

  const ranked = [...pool].sort((a, b) => scoreCandidate(b, prefs) - scoreCandidate(a, prefs));

  // Pick 2 to 3 balanced stops trying to keep combined cost close to budget
  const selected: CandidateExperience[] = [];
  let runningCost = 0;

  for (const exp of ranked) {
    if (selected.length >= 3) break;
    if (selected.length === 0) {
      selected.push(exp);
      runningCost += exp.price;
    } else if (runningCost + exp.price <= prefs.budget * 1.35 || selected.length < 2) {
      selected.push(exp);
      runningCost += exp.price;
    }
  }

  // Order selected stops chronologically (AM first, then early PM, then late PM)
  const timeWeight = (t: string) => {
    const lower = t.toLowerCase();
    const num = parseInt(lower, 10) || 6;
    if (lower.includes('am')) return num === 12 ? 0 : num;
    return num === 12 ? 12 : num + 12;
  };
  selected.sort((a, b) => timeWeight(a.time) - timeWeight(b.time));

  const stops: ItineraryStop[] = selected.map((exp, idx) => {
    const reasons: string[] = [];
    if (prefs.interests.some((i) => i.toLowerCase() === exp.category.toLowerCase())) {
      reasons.push(`matches your interest in ${exp.category.toLowerCase()}`);
    }
    if (exp.price <= prefs.budget) {
      reasons.push(`fits comfortably within ₹${prefs.budget} per person`);
    }
    if (reasons.length === 0) {
      reasons.push(`highly rated (${exp.rating.toFixed(1)}★) in ${exp.location}`);
    }

    return {
      order: idx + 1,
      timeSlot: inferSlot(exp.time, idx),
      experienceId: exp.id,
      whyRecommended: `Recommended because it ${reasons.join(' and ')} — ${exp.shortTagline}`,
      suggestedTiming: `${exp.date} at ${exp.time} (${exp.duration})`,
    };
  });

  const estimatedCostPerPerson = selected.reduce((sum, e) => sum + e.price, 0);
  const totalEstimatedGroupBudget = estimatedCostPerPerson * prefs.groupSize;
  const selectedIdSet = new Set(selected.map((s) => s.id));
  const alternativeIds = ranked
    .filter((e) => !selectedIdSet.has(e.id))
    .slice(0, 3)
    .map((e) => e.id);

  const cityLabel = prefs.city === 'All' ? 'your chosen cities' : prefs.city;
  const occasionSuffix = prefs.occasion ? ` for ${prefs.occasion}` : '';

  const travelConsiderations: string[] = [
    `Plan 20–30 minutes of buffer time between venues in ${cityLabel} during peak weekend hours.`,
    selected.some((s) => s.experienceType === 'Outdoor')
      ? 'Includes an outdoor stop — check the local evening forecast and carry comfortable footwear.'
      : 'All stops are comfortably sheltered, making this plan weather-resilient.',
    `Estimated at ₹${estimatedCostPerPerson.toLocaleString('en-IN')} per person (₹${totalEstimatedGroupBudget.toLocaleString('en-IN')} total for ${prefs.groupSize} ${prefs.groupSize === 1 ? 'person' : 'people'}), excluding optional food or transport.`,
  ];

  return {
    title: `${cityLabel} ${prefs.date || 'Weekend'} Plan${occasionSuffix}`,
    summary: `A curated ${stops.length}-stop itinerary in ${cityLabel} tailored for a group of ${prefs.groupSize}, balancing your preferences and budget.`,
    stops,
    estimatedCostPerPerson,
    totalEstimatedGroupBudget,
    travelConsiderations,
    alternativeIds,
  };
}

async function generateWithOpenRouter(
  candidates: CandidateExperience[],
  prefs: {
    city: string;
    date: string;
    budget: number;
    groupSize: number;
    interests: string[];
    occasion: string;
    preferredTime: string;
    indoorOutdoor: string;
  }
): Promise<GeneratedItinerary | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_openrouter_api_key_here' || apiKey === 'your_key_here') {
    return null;
  }

  const model = process.env.OPENROUTER_MODEL?.trim() || 'openai/gpt-4o-mini';

  // Filter relevant experiences before sending to LLM to minimize tokens and keep relevance high
  const inCity =
    prefs.city && prefs.city !== 'All'
      ? candidates.filter((c) => c.city.toLowerCase() === prefs.city.toLowerCase())
      : candidates;
  const pool = inCity.length >= 2 ? inCity : candidates;
  const topCandidates = [...pool]
    .sort((a, b) => scoreCandidate(b, prefs) - scoreCandidate(a, prefs))
    .slice(0, 12);

  const allowedIds = new Set(topCandidates.map((c) => c.id));
  const candidateById = new Map(topCandidates.map((c) => [c.id, c]));

  const systemPrompt = [
    'You are the AI Weekend Planner for DISTRICT, an urban experience discovery platform.',
    'STRICT RULES:',
    '1. ONLY choose experiences from the provided JSON list using their exact "id". NEVER invent new experiences, venues, or prices.',
    '2. Do NOT claim real-time live ticket availability or live opening hours; present the output strictly as a suggested itinerary.',
    '3. Select 2 to 3 complementary stops ordered logically (Morning -> Afternoon -> Evening) and 2 to 3 alternativeIds from the remaining provided experiences.',
    '4. Return ONLY valid JSON matching this exact schema:',
    '{',
    '  "title": "string",',
    '  "summary": "string (1-2 concise sentences)",',
    '  "stops": [{ "order": 1, "timeSlot": "Morning|Afternoon|Evening", "experienceId": "exact_id", "whyRecommended": "string", "suggestedTiming": "string" }],',
    '  "travelConsiderations": ["string", "string", "string"],',
    '  "alternativeIds": ["exact_id"]',
    '}',
  ].join('\n');

  const userPayload = {
    preferences: {
      city: prefs.city,
      date: prefs.date,
      budgetPerPersonINR: prefs.budget,
      groupSize: prefs.groupSize,
      interests: prefs.interests,
      occasion: prefs.occasion || 'General outing',
      preferredTime: prefs.preferredTime,
      indoorOutdoor: prefs.indoorOutdoor,
    },
    availableExperiences: topCandidates.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      city: e.city,
      location: e.location,
      price: e.price,
      rating: e.rating,
      date: e.date,
      time: e.time,
      duration: e.duration,
      experienceType: e.experienceType,
      suitableFor: e.suitableFor,
      tagline: e.shortTagline,
    })),
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
        'X-Title': 'DISTRICT Experience Discovery',
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(userPayload) },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent || typeof rawContent !== 'string') return null;

    // Strip optional markdown code fences if a model wraps JSON
    const cleaned = rawContent.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;

    const rawStops = Array.isArray(parsed.stops) ? parsed.stops : [];
    const seenStopIds = new Set<string>();
    const validStops: ItineraryStop[] = [];

    for (const item of rawStops) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const expId = sanitizeString(obj.experienceId, 80);
      if (!allowedIds.has(expId) || seenStopIds.has(expId)) continue;
      seenStopIds.add(expId);
      const matched = candidateById.get(expId)!;
      validStops.push({
        order: validStops.length + 1,
        timeSlot: sanitizeString(obj.timeSlot, 30) || inferSlot(matched.time, validStops.length),
        experienceId: expId,
        whyRecommended:
          sanitizeString(obj.whyRecommended, 280) ||
          `Curated match in ${matched.location} (${matched.rating.toFixed(1)}★).`,
        suggestedTiming:
          sanitizeString(obj.suggestedTiming, 80) || `${matched.date} at ${matched.time}`,
      });
    }

    if (validStops.length === 0) return null;

    const estimatedCostPerPerson = validStops.reduce((sum, s) => {
      const exp = candidateById.get(s.experienceId);
      return sum + (exp ? exp.price : 0);
    }, 0);

    const rawAlts = Array.isArray(parsed.alternativeIds) ? parsed.alternativeIds : [];
    const alternativeIds = rawAlts
      .map((id) => sanitizeString(id, 80))
      .filter((id) => allowedIds.has(id) && !seenStopIds.has(id))
      .slice(0, 3);

    const rawConsiderations = Array.isArray(parsed.travelConsiderations)
      ? parsed.travelConsiderations
      : [];
    const travelConsiderations = rawConsiderations
      .map((c) => sanitizeString(c, 220))
      .filter(Boolean)
      .slice(0, 4);

    return {
      title:
        sanitizeString(parsed.title, 100) ||
        `${prefs.city === 'All' ? 'Curated' : prefs.city} Weekend Plan`,
      summary:
        sanitizeString(parsed.summary, 320) ||
        `A tailored itinerary for ${prefs.groupSize} built from available local experiences.`,
      stops: validStops,
      estimatedCostPerPerson,
      totalEstimatedGroupBudget: estimatedCostPerPerson * prefs.groupSize,
      travelConsiderations:
        travelConsiderations.length > 0
          ? travelConsiderations
          : [
              'Allow 20–30 minutes between venues for local transit.',
              'Suggested timings are recommendations — check individual experience schedules before booking.',
            ],
      alternativeIds,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '120kb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // AI Weekend Planner endpoint (OpenRouter with resilient local fallback)
  app.post('/api/recommend', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as RecommendRequestBody;
    const candidates = sanitizeExperiences(body.experiences);

    if (candidates.length === 0) {
      res.status(400).json({ error: 'Please provide at least one experience in the catalog.' });
      return;
    }

    const prefs = {
      city: sanitizeString(body.city, 60) || 'Delhi',
      date: sanitizeString(body.date, 60) || 'This Weekend',
      budget: Math.max(200, Math.min(20000, Number(body.budget) || 1000)),
      groupSize: Math.max(1, Math.min(20, Math.round(Number(body.groupSize) || 2))),
      interests: Array.isArray(body.interests)
        ? body.interests.map((i) => sanitizeString(i, 40)).filter(Boolean).slice(0, 10)
        : [],
      occasion: sanitizeString(body.occasion, 80),
      preferredTime: sanitizeString(body.preferredTime, 40) || 'Flexible',
      indoorOutdoor: sanitizeString(body.indoorOutdoor, 40) || 'No preference',
    };

    const aiResult = await generateWithOpenRouter(candidates, prefs);

    if (aiResult) {
      res.json({
        source: 'openrouter',
        notice: null,
        itinerary: aiResult,
      });
      return;
    }

    const fallbackItinerary = buildLocalFallbackItinerary(candidates, prefs);
    res.json({
      source: 'local-fallback',
      notice:
        'Personalized AI recommendations are temporarily unavailable. Showing curated local recommendations based on your preferences.',
      itinerary: fallbackItinerary,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`DISTRICT server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
