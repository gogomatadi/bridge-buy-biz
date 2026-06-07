import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@3.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const adminEmail = Deno.env.get("ADMIN_EMAIL");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SupplierRegistrationData {
  company_name: string;
  company_type: string;
  company_email: string;
  company_phone: string;
  street_address: string;
  city: string;
  state_province: string;
  postal_code: string;
  contact_person_name: string;
  product_categories: string[];
  minimum_order_value?: number;
  service_radius_km?: number;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const data: SupplierRegistrationData = await req.json();

    console.log("Sending supplier registration notification to:", adminEmail);

    const emailHtml = `
      <h1>New Supplier Registration</h1>
      <h2>Company Information</h2>
      <ul>
        <li><strong>Company Name:</strong> ${data.company_name}</li>
        <li><strong>Company Type:</strong> ${data.company_type}</li>
        <li><strong>Email:</strong> ${data.company_email}</li>
        <li><strong>Phone:</strong> ${data.company_phone}</li>
      </ul>
      
      <h2>Contact Person</h2>
      <p>${data.contact_person_name || 'Not provided'}</p>
      
      <h2>Location</h2>
      <ul>
        <li><strong>Address:</strong> ${data.street_address}</li>
        <li><strong>City:</strong> ${data.city}</li>
        <li><strong>Province:</strong> ${data.state_province}</li>
        <li><strong>Postal Code:</strong> ${data.postal_code}</li>
      </ul>
      
      <h2>Business Details</h2>
      <ul>
        <li><strong>Product Categories:</strong> ${data.product_categories.join(', ')}</li>
        ${data.minimum_order_value ? `<li><strong>Minimum Order Value:</strong> R${data.minimum_order_value}</li>` : ''}
        ${data.service_radius_km ? `<li><strong>Service Radius:</strong> ${data.service_radius_km} km</li>` : ''}
      </ul>
    `;

    const emailResponse = await resend.emails.send({
      from: "SupplyLink <onboarding@resend.dev>",
      to: [adminEmail!],
      subject: `New Supplier Registration: ${data.company_name}`,
      html: emailHtml,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-supplier-registration function:", error);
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
