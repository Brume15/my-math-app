import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
const client = new OpenAI();

export async function POST(request:NextRequest) {
  const body = await request.json()
  const problem = body.problem
  const completion = await client.chat.completions.create({ 
    model: "gpt-4o-mini",
    messages: [
      {
        role: "developer",
        content: "You are a math tutor. Answer questions clearly with step by step explanations and exampels where needed. Only answer math related questions"
      },
      {
        role: "user",
        content: problem
      }
    ]
  })
  return NextResponse.json({message:completion.choices[0].message.content})
}

