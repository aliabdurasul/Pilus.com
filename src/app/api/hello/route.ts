import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({
    project: 'pilus.ai',
    status: 'fresh',
    message: 'Pilus.ai projesine hoş geldiniz!',
    remote: 'https://github.com/aliabdurasul/Pilus.com.git',
  })
}
