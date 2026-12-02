import { NextResponse } from "next/server";
import { syncAll } from "@/lib/ops";
export async function POST() { return NextResponse.json(await syncAll()); }
