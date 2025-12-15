import type { Context, Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const formData = await req.json();

    // Generate unique submission ID using timestamp and application ID
    const timestamp = new Date().toISOString();
    const applicationId = formData["Application ID"] || `APP-${Date.now()}`;
    const submissionKey = `${timestamp}_${applicationId}`;

    // Add submission metadata
    formData["Submission Timestamp"] = timestamp;
    formData["Submission Key"] = submissionKey;

    // Store in Netlify Blobs
    const store = getStore("ds160-submissions");
    await store.setJSON(submissionKey, formData);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Application submitted successfully",
        submissionKey: submissionKey,
        applicationId: applicationId,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error saving submission:", error);
    return new Response(
      JSON.stringify({
        error: "Failed to save application",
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
  path: "/api/submit-application",
};
