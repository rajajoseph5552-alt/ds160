import type { Context, Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

export default async (req: Request, context: Context) => {
  try {
    const store = getStore("ds160-submissions");
    const { blobs } = await store.list();

    if (blobs.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "No submissions found",
          submissions: [],
          count: 0,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Fetch all submissions
    const submissions = [];
    for (const blob of blobs) {
      const data = await store.get(blob.key, { type: "json" });
      if (data) {
        submissions.push(data);
      }
    }

    // Sort by submission timestamp (newest first)
    submissions.sort((a, b) => {
      const dateA = new Date(a["Submission Timestamp"] || 0);
      const dateB = new Date(b["Submission Timestamp"] || 0);
      return dateB.getTime() - dateA.getTime();
    });

    // Get all unique field names across all submissions
    const allFields = new Set<string>();
    submissions.forEach((sub) => {
      Object.keys(sub).forEach((key) => allFields.add(key));
    });

    // Define field order for better organization
    const priorityFields = [
      "Application ID",
      "Submission Timestamp",
      "Submission Key",
      "surname",
      "givenNames",
      "email",
      "primaryPhone",
      "dateOfBirth",
      "nationality",
      "passportNumber",
      "purposeOfTrip",
      "arrivalDate",
    ];

    // Sort fields: priority fields first, then alphabetically
    const sortedFields = [...allFields].sort((a, b) => {
      const aIndex = priorityFields.indexOf(a);
      const bIndex = priorityFields.indexOf(b);
      if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;
      return a.localeCompare(b);
    });

    // Create CSV-like data structure for Excel export
    const headers = sortedFields;
    const rows = submissions.map((sub) =>
      headers.map((field) => {
        const value = sub[field];
        return value !== undefined && value !== null ? String(value) : "";
      })
    );

    return new Response(
      JSON.stringify({
        success: true,
        count: submissions.length,
        headers: headers,
        rows: rows,
        submissions: submissions,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error retrieving submissions:", error);
    return new Response(
      JSON.stringify({
        error: "Failed to retrieve submissions",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};

export const config: Config = {
  path: "/api/get-submissions",
};
