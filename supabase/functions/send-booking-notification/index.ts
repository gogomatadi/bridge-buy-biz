import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

async function sendEmail(to: string, subject: string, html: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "SupplyLink <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
    }),
  });
  return response.json();
}



const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface BookingNotificationRequest {
  providerId: string;
  providerType: 'supplier' | 'service_provider';
  bookingId?: string;
  customerEmail?: string;
  customerName?: string;
  notificationType: 'new_booking' | 'booking_confirmed' | 'booking_rejected' | 'booking_rescheduled';
  bookingDetails?: {
    customerName: string;
    customerEmail: string;
    serviceType: string;
    requestedDate: string;
    requestedTime: string;
  };
  details?: {
    originalDate?: string;
    originalTime?: string;
    newDate?: string;
    newTime?: string;
    notes?: string;
    rejectionReason?: string;
  };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const data: BookingNotificationRequest = await req.json();
    const { providerId, providerType, notificationType, bookingDetails, customerEmail, customerName, details } = data;

    // Get provider details
    const table = providerType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
    const { data: provider, error: providerError } = await supabaseClient
      .from(table)
      .select('company_name, company_email')
      .eq('id', providerId)
      .single();

    if (providerError || !provider) {
      throw new Error('Provider not found');
    }

    let emailSubject = '';
    let emailHtml = '';
    let toEmail = '';

    switch (notificationType) {
      case 'new_booking':
        // Notify provider about new booking
        toEmail = provider.company_email;
        emailSubject = `New Booking Request from ${bookingDetails?.customerName}`;
        emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #333;">New Booking Request</h1>
            <p>Hello ${provider.company_name},</p>
            <p>You have received a new booking request:</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Customer:</strong> ${bookingDetails?.customerName}</p>
              <p><strong>Email:</strong> ${bookingDetails?.customerEmail}</p>
              <p><strong>Service:</strong> ${bookingDetails?.serviceType}</p>
              <p><strong>Date:</strong> ${bookingDetails?.requestedDate}</p>
              <p><strong>Time:</strong> ${bookingDetails?.requestedTime}</p>
            </div>
            <p>Please log in to your dashboard to accept, reject, or propose a new time.</p>
            <p>Best regards,<br>SupplyLink Team</p>
          </div>
        `;
        break;

      case 'booking_confirmed':
        // Notify customer about confirmation
        toEmail = customerEmail!;
        emailSubject = `Booking Confirmed with ${provider.company_name}`;
        emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #22c55e;">Booking Confirmed! ✓</h1>
            <p>Hello ${customerName},</p>
            <p>Great news! Your booking with <strong>${provider.company_name}</strong> has been confirmed.</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Date:</strong> ${details?.originalDate}</p>
              <p><strong>Time:</strong> ${details?.originalTime}</p>
              ${details?.notes ? `<p><strong>Notes from provider:</strong> ${details.notes}</p>` : ''}
            </div>
            <p>If you have any questions, please contact the provider directly.</p>
            <p>Best regards,<br>SupplyLink Team</p>
          </div>
        `;
        break;

      case 'booking_rejected':
        // Notify customer about rejection
        toEmail = customerEmail!;
        emailSubject = `Booking Update from ${provider.company_name}`;
        emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #ef4444;">Booking Could Not Be Confirmed</h1>
            <p>Hello ${customerName},</p>
            <p>Unfortunately, your booking request with <strong>${provider.company_name}</strong> could not be confirmed.</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Reason:</strong> ${details?.rejectionReason}</p>
            </div>
            <p>We encourage you to reach out to the provider directly or try booking a different time.</p>
            <p>Best regards,<br>SupplyLink Team</p>
          </div>
        `;
        break;

      case 'booking_rescheduled':
        // Notify customer about reschedule proposal
        toEmail = customerEmail!;
        emailSubject = `New Time Proposed by ${provider.company_name}`;
        emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #3b82f6;">New Time Proposed</h1>
            <p>Hello ${customerName},</p>
            <p><strong>${provider.company_name}</strong> has proposed a new time for your booking.</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Originally Requested:</strong> ${details?.originalDate} at ${details?.originalTime}</p>
              <p><strong>Proposed New Time:</strong> ${details?.newDate} at ${details?.newTime}</p>
              ${details?.notes ? `<p><strong>Message:</strong> ${details.notes}</p>` : ''}
            </div>
            <p>Please contact the provider directly to confirm the new time or discuss alternatives.</p>
            <p>Best regards,<br>SupplyLink Team</p>
          </div>
        `;
        break;
    }

    if (toEmail) {
      const emailResponse = await sendEmail(toEmail, emailSubject, emailHtml);
      console.log("Email sent successfully:", emailResponse);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-booking-notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
