"use client";

import React from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import ClassRemindersFuture from "./ClassRemindersFuture";
import FeeRemindersPage from "./FeeReminderFuture";

export default function Page() {
  return (
    <div className="">
      <Tabs defaultValue="class" className="w-full">
        {/* 🔹 Tabs Header */}
        <TabsList className="flex justify-center bg-white  gap-2 dark:bg-[#122031]">
          <TabsTrigger
            value="class"
            className="px-4 py-2 text-sm font-medium rounded-md data-[state=active]:bg-gray-600 data-[state=active]:text-white transition-all"
          >
            Class Reminders
          </TabsTrigger>

          <TabsTrigger
            value="fee"
            className="px-4 py-2 text-sm font-medium rounded-md data-[state=active]:bg-gray-600 data-[state=active]:text-white transition-all"
          >
            Fee Reminders
          </TabsTrigger>
        </TabsList>

        {/* 🔹 Tabs Content */}
        <TabsContent value="class">
          <ClassRemindersFuture />
        </TabsContent>

        <TabsContent value="fee">
          <FeeRemindersPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
