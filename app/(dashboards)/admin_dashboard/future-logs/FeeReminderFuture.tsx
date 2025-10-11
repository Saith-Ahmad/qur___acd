"use client";

import { useEffect, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/global/data-table";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import LoadingSkeleton from "@/components/pages/(dashboards)/Admin-Dashboard/loading/loadingSkeleton";

// ✅ Types
type InquiryRow = {
    _id: string;
    name?: string;
    email?: string;
    phone?: string;
    dueDate?: string | Date;
    extendedDueDate?: string | Date;
};

// ✅ Helper — get local date string safely (e.g., "2025-11-20")
function getLocalDateOnly(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export default function FeeRemindersPage() {
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
    const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // ✅ Table columns
    const columns: ColumnDef<InquiryRow>[] = [
        {
            accessorKey: "name",
            header: "Name",
            cell: ({ row }) => (
                <span className="px-2 py-1 rounded-sm text-xs font-medium capitalize bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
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
                <span className="px-2 py-1 rounded-sm text-xs font-medium capitalize bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
                    {row.original.phone ?? "-"}
                </span>
            ),
        },
        {
            accessorKey: "dueDate",
            header: "Due Date",
            cell: ({ row }) => {
                const date = row.original.dueDate
                    ? format(new Date(row.original.dueDate), "dd MMM yyyy")
                    : "-";
                return (
                    <span className="px-2 py-1 rounded-sm text-xs font-medium capitalize bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300">
                        {date}
                    </span>
                );
            },
        },
        {
            accessorKey: "extendedDueDate",
            header: "Link Disable Date",
            cell: ({ row }) => {
                const date = row.original.extendedDueDate
                    ? format(new Date(row.original.extendedDueDate), "dd MMM yyyy")
                    : "-";
                return (
                    <span className="px-2 py-1 rounded-sm text-xs font-medium capitalize bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
                        {date}
                    </span>
                );
            },
        },
        {
  accessorKey: "expectedReminders",
  header: "Expected Reminders",
  cell: ({ row }) => {
    const dueDate = row.original.dueDate
      ? new Date(row.original.dueDate)
      : null;

    const extendedDate = row.original.extendedDueDate
      ? new Date(row.original.extendedDueDate)
      : null;

    if (!dueDate || !extendedDate) return "-";


    // Format both dates like "10-Dec-2025"
    const formattedDue = format(dueDate, "dd-MMM-yyyy");
    const formattedExtended = format(extendedDate, "dd-MMM-yyyy");

    return (
      <span className="px-2 py-1 rounded-sm text-xs font-medium capitalize bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
        {`${formattedDue} — ${formattedExtended}`}
      </span>
    );
  },
},

    ];

    // ✅ Fetch API based on selected date
    const fetchByDate = async (date: Date) => {
        try {
            setLoading(true);
            setError(null);

            // ✅ Convert date to local yyyy-mm-dd (timezone-safe)
            const localDate = getLocalDateOnly(date);

            const res = await fetch(
                `/api/automations/fee-reminders/by-day?date=${localDate}`
            );
            const body = await res.json();

            if (!res.ok) throw new Error(body?.error || "Failed to fetch inquiries");

            const arr = Array.isArray(body)
                ? body
                : Array.isArray(body.inquiries)
                    ? body.inquiries
                    : Array.isArray(body.data)
                        ? body.data
                        : [];

            const normalized = arr.map((i: any) => ({
                _id: i._id,
                name: i.name,
                email: i.email,
                phone: i.phone,
                dueDate: i.dueDate,
                extendedDueDate: i.extendedDueDate,
            }));

            setInquiries(normalized);
        } catch (err: any) {
            console.error("FeeReminders fetch error:", err);
            setError(err?.message || "Failed to load inquiries");
            toast.error(err?.message || "Failed to load inquiries");
            setInquiries([]);
        } finally {
            setLoading(false);
        }
    };

    // ✅ Trigger API call when date changes
    useEffect(() => {
        if (!selectedDate) return;
        fetchByDate(selectedDate);
    }, [selectedDate]);

    const readable = selectedDate
        ? format(selectedDate, "EEEE, MMMM d, yyyy")
        : "—";

    return (
        <div className="bg-white  dark:bg-[#122031] rounded-xl shadow-md md:p-4 max-w-[90vw] md:max-w-[80vw]">
            <div className="flex max-md:p-4  flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <div className="flex flex-col gap-4">
                    <h2 className="text-2xl font-medium">Fee Reminders — Future Schedule</h2>

                    <div className="flex justify-start items-center gap-3 mr-20">
                        <div className="text-sm text-gray-600 dark:text-gray-300 mr-2">
                            Selected date:{" "}
                            <span className="text-accent font-medium">{readable}</span>
                        </div>

                        {/* 📅 Calendar with restricted date range */}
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
                                    disabled={(date) => {
                                        const today = new Date();
                                        const fortyDays = new Date(today);
                                        fortyDays.setDate(fortyDays.getDate() + 40);

                                        today.setHours(0, 0, 0, 0);
                                        const compare = new Date(date);
                                        compare.setHours(0, 0, 0, 0);

                                        // Disable past dates and those beyond 40 days from today
                                        return compare < today || compare > fortyDays;
                                    }}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    <p className="text-sm text-blue-700 dark:text-blue-300">
                        Fee reminders are scheduled to be sent to the following parents (inquiries) on{" "}
                        <span className="font-bold italic">{readable}</span>.
                    </p>
                    <p className="text-yellow-800 dark:text-yellow-300">
                        Note: This will only apply if the payment has not been made by that date.
                    </p>

                </div>
            </div>

            {error && <div className="text-red-500 mb-3">{error}</div>}

            {loading ? (
                <LoadingSkeleton />
            ) : (
                <DataTable
                    columns={columns}
                    data={inquiries}
                    searchPlaceholder="Search inquiries"
                />
            )}
        </div>
    );
}
