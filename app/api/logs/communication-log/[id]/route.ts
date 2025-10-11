import { connectToDB } from "@/lib/db/db";
import CommunicationLog from "@/models/communicationLogModel";
import { NextResponse } from "next/server";

export async function DELETE(
  _: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDB();
    const { id } = await context.params;

    const log = await CommunicationLog.findById(id);
    if (!log) {
      return NextResponse.json({ error: "Log not found" }, { status: 404 });
    }

    // 2️⃣ Delete the document from DB
    await CommunicationLog.findByIdAndDelete(id);

    return NextResponse.json(
      { message: "Log  deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error(" DELETE Log Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
