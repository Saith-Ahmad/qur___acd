import { connectToDB } from "@/lib/db/db";
import inquireModel from "@/models/inquire.model";
import studentModel from "@/models/student.model";
import { NextResponse } from "next/server";

// 🧩 Normalize date (ignore time)
function normalizeDate(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  d.setHours(0, 0, 0, 0);
  return d;
}

// 🧠 JS Fallback validation (due → extended + 7)
function isWithinReminderRange(provided: Date, due: Date, extended: Date): boolean {
  const normalize = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  const p = normalize(provided);
  const d = normalize(due);
  const e = normalize(extended);


  return p >= d && p <= e;
}

export async function GET(request: Request) {
  try {
    await connectToDB();

    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");

    if (!dateParam)
      return NextResponse.json({ error: "Missing 'date' query parameter" }, { status: 400 });

    const providedDate = normalizeDate(dateParam);

    // 1️⃣ Get active students
    const activeStudents = await studentModel.find(
      { status: { $ne: "quit" }, parentInquiry: { $ne: null } },
      { parentInquiry: 1 }
    );

    const linkedInquiryIds = activeStudents.map((s) => s.parentInquiry.toString());

    // 2️⃣ Fetch inquiries within (due → extendedDueDate + 7)
    const inquiries = await inquireModel.find(
      {
        _id: { $in: linkedInquiryIds },
        $expr: {
          $and: [
            // dateParam >= dueDate
            {
              $gte: [
                dateParam,
                { $dateToString: { format: "%Y-%m-%d", date: "$dueDate" } },
              ],
            },
            // dateParam <= extendedDueDate + 7 days
            {
              $lte: [
                dateParam,
                {
                  $dateToString: {
                    format: "%Y-%m-%d",
                    date: {
                      $dateAdd: { startDate: "$extendedDueDate", unit: "day", amount: 1 },
                    },
                  },
                },
              ],
            },
          ],
        },
      },
      {
        name: 1,
        email: 1,
        phone: 1,
        paymentLink: 1,
        wisepaymentLink: 1,
        dueDate: 1,
        extendedDueDate: 1,
        paymentStatus: 1,
      }
    ).sort({ dueDate: 1 });

    // 3️⃣ Final JS filter (safety)
    const final = inquiries.filter((inq) =>
      isWithinReminderRange(
        providedDate,
        new Date(inq.dueDate),
        new Date(inq.extendedDueDate)
      )
    );

    return NextResponse.json(final, { status: 200 });
  } catch (error: any) {
    console.error("❌ Error fetching reminders:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
