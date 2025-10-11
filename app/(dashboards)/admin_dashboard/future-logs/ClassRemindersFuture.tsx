"use client";

import { useEffect, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/global/data-table";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { CalendarIcon, X, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import LoadingSkeleton from "@/components/pages/(dashboards)/Admin-Dashboard/loading/loadingSkeleton";

// Helper to convert Date -> 3-letter Day abbreviation used in DB
const getDayAbbr = (date: Date) =>
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getDay()];

type StudentRow = {
    _id: string;
    name?: string;
    email?: string;
    phone?: string;
    educationalEmail?: string; // sometimes edu email field name differs, guard for it
    parentInquiry?: { email?: string; name?: string; phone?: string };
    course?: { title?: string } | null;
    teacherAssigned?: { name?: string } | null;
};

export default function ClassRemindersPage() {
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
    const [students, setStudents] = useState<StudentRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Columns to pass to your DataTable (matches pattern you showed)
    const columns: ColumnDef<StudentRow>[] = [
        {
            accessorKey: "name",
            header: "Name",
            cell: ({ row }) => (
                <span
                    className={`px-2 py-1 rounded-sm text-xs font-medium capitalize bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 (
                        row.original.name ?? "-"
                    )}`}
                >
                    {row.original.name ?? "-"}
                </span>
            ),
        },
        {
            accessorKey: "email",
            header: "Email",
            cell: ({ row }) => row.original.email ?? "-",
        },
        {
            accessorKey: "phone",
            header: "Phone",
            cell: ({ row }) => (
                <span
                    className={`px-2 py-1 rounded-sm text-xs font-medium capitalize bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 (
                        row.original.phone ?? "-"
                    )}`}
                >
                    {row.original.phone ?? "-"}
                </span>
            ),
        },
        {
            accessorKey: "educationMail",
            header: "Educational Email",
             cell: ({ row }) => (
                <span
                    className={`px-2 py-1 rounded-sm text-xs font-medium capitalize bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300 (
                        row.original.educationalEmail ?? "-"
                    )}`}
                >
                    {row.original.educationalEmail ?? "-"}
                </span>
            ),
        },
        {
            accessorKey: "parentInquiry.name",
            header: "Parent Name",
            cell: ({ row }) => (
                <span
                    className={`px-2 py-1 rounded-sm text-xs font-medium capitalize bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 (
                        row.original.parentInquiry?.name ?? "-"
                    )}`}
                >
                    {row.original.parentInquiry?.name ?? "-"}
                </span>
            ),
        },
        {
            accessorKey: "parentInquiry.email",
            header: "Parent Email",
            cell: ({ row }) => row.original.parentInquiry?.email ?? "-",
        },
        {
            accessorKey: "parentInquiry.phone",
            header: "Parent Phone",
           cell: ({ row }) => (
                <span
                    className={`px-2 py-1 rounded-sm text-xs font-medium capitalize bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 (
                        row.original.parentInquiry?.phone ?? "-"
                    )}`}
                >
                    {row.original.parentInquiry?.phone ?? "-"}
                </span>
            ),
        },
    ];

    // fetch function (dayAbbr: "Mon" etc)
    const fetchByDay = async (dayAbbr: string) => {
        try {
            setLoading(true);
            setError(null);

            // call the new API that returns filtered students for the day
            const res = await fetch(`/api/db/students/by-classdays?day=${encodeURIComponent(dayAbbr)}`, {
                headers: {
                    // include the internal key if your API requires it
                    "x-internal-key": process.env.NEXT_PUBLIC_INTERNAL_API_KEY ?? "",
                },
            });

            const body = await res.json();

            if (!res.ok) {
                throw new Error(body?.error || "Failed to fetch students");
            }

            // API returns { students: [...], total: N } or maybe top-level array depending on implementation
            const arr = Array.isArray(body)
                ? body
                : Array.isArray(body.students)
                    ? body.students
                    : Array.isArray(body.data)
                        ? body.data
                        : [];

            // make sure to map educationalEmail field if your DB uses different name (just in case)
            const normalized = arr.map((s: any) => ({
                _id: s._id,
                name: s.name,
                email: s.email,
                phone: s.phone,
                educationalEmail: s.educationMail ?? s.educationalEmail ?? s.education_email ?? null,
                parentInquiry: s.parentInquiry ?? null,
                course: s.course ?? null,
                teacherAssigned: s.teacherAssigned ?? null,
                status: s.status ?? null,
            }));

            setStudents(normalized);
        } catch (err: any) {
            console.error("ClassReminders fetch error:", err);
            setError(err?.message || "Failed to load students");
            toast.error(err?.message || "Failed to load students");
            setStudents([]);
        } finally {
            setLoading(false);
        }
    };

    // on calendar change -> fetch API for selected day
    useEffect(() => {
        if (!selectedDate) return;
        const day = getDayAbbr(selectedDate);
        fetchByDay(day);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDate]);

    const readable = selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "—";

    return (
        <div className="bg-white dark:bg-[#122031] rounded-xl shadow-md md:p-4 max-w-[90vw] md:max-w-[80vw]">
            <div className="flex max-md:p-4 flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">

                <div className="flex flex-col gap-4">
                    <h2 className="text-2xl font-medium">Class Reminders — Future Schedule</h2>

                    <div className="flex justify-start items-center gap-3 mr-20">
                        <div className="text-sm text-gray-600 dark:text-gray-300 mr-2">
                            Selected date: <span className="text-accent font-medium">{readable}</span>
                        </div>

                        {/* Dropdown calendar (small) */}
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="flex items-center gap-2">
                                    {selectedDate ? format(selectedDate, "dd MMM yyyy") : "Pick date"}
                                    <CalendarIcon className="w-4 h-4 opacity-70" />
                                </Button>
                            </PopoverTrigger>

                            <PopoverContent align="start" className="p-2 w-auto">
                                <Calendar
                                    mode="single"
                                    selected={selectedDate ?? undefined}
                                    onSelect={(d) => setSelectedDate(d ?? null)}
                                    // disable past dates (today allowed)
                                    disabled={(date) => {
                                        const today = new Date();
                                        today.setHours(0, 0, 0, 0);
                                        const compare = new Date(date);
                                        compare.setHours(0, 0, 0, 0);
                                        return compare < today;
                                    }}
                                />
                                <div className="mt-2 flex gap-2">

                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <p className="text-sm text-blue-700 dark:text-blue-300">Class Reminders will possibly be sent to below listed students and their parents on <span className="font-bold italic">{readable}</span></p>


                </div>


            </div>

            {error && <div className="text-red-500 mb-3">{error}</div>}

            {loading ? (
                <LoadingSkeleton />
            ) : (
                <DataTable columns={columns} data={students} searchPlaceholder="Search students" />
            )}
        </div>
    );
}
