import { connectToDB } from "@/lib/db/db";
import { NextResponse } from "next/server";
import Student from "@/models/student.model";
import inquireModel from "@/models/inquire.model";

// ✅ GET students filtered by class day
export async function GET(request: Request) {
  try {
   
    await connectToDB();

    const { searchParams } = new URL(request.url);
    const day = searchParams.get("day");

    if (!day) {
      return NextResponse.json(
        { error: "Missing 'day' query parameter (e.g., ?day=Mon)" },
        { status: 400 }
      );
    }

    // ✅ Query students whose classDays array includes this day
    const students = await Student.find({
      classDays: { $in: [day] },
    })
      .select("name email phone educationMail")
      .populate("parentInquiry", "email name phone")
      .sort({ serialNumber: -1 });

    return NextResponse.json({ students, total: students.length }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching students by day:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
