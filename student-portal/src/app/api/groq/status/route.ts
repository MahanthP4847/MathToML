import { NextResponse } from 'next/server';
import { DEFAULT_GROQ_MODEL, GROQ_MODELS } from '@/lib/groqPrompt';

export const dynamic = 'force-dynamic';

export async function GET() {
  const hasServerKey = Boolean(process.env.GROQ_API_KEY?.trim());

  return NextResponse.json({
    hasServerKey,
    defaultModel: DEFAULT_GROQ_MODEL,
    availableModels: [...GROQ_MODELS],
  });
}
