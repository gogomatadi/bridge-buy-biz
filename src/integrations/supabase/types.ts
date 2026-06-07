export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          customer_requirements: string | null
          duration_minutes: number | null
          id: string
          proposed_new_date: string | null
          proposed_new_time: string | null
          provider_id: string
          provider_notes: string | null
          provider_type: Database["public"]["Enums"]["provider_type"]
          rejection_reason: string | null
          requested_date: string
          requested_time: string
          service_description: string | null
          service_type: string | null
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          customer_requirements?: string | null
          duration_minutes?: number | null
          id?: string
          proposed_new_date?: string | null
          proposed_new_time?: string | null
          provider_id: string
          provider_notes?: string | null
          provider_type: Database["public"]["Enums"]["provider_type"]
          rejection_reason?: string | null
          requested_date: string
          requested_time: string
          service_description?: string | null
          service_type?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          customer_requirements?: string | null
          duration_minutes?: number | null
          id?: string
          proposed_new_date?: string | null
          proposed_new_time?: string | null
          provider_id?: string
          provider_notes?: string | null
          provider_type?: Database["public"]["Enums"]["provider_type"]
          rejection_reason?: string | null
          requested_date?: string
          requested_time?: string
          service_description?: string | null
          service_type?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: []
      }
      business_profiles: {
        Row: {
          annual_revenue_range: string | null
          business_description: string | null
          business_email: string | null
          business_name: string
          business_phone: string | null
          business_registration_number: string | null
          business_type: string
          city: string
          country: string
          created_at: string
          delivery_preferences: Json | null
          id: string
          latitude: number | null
          longitude: number | null
          number_of_employees: number | null
          postal_code: string
          preferred_categories: string[] | null
          preferred_payment_methods: string[] | null
          state_province: string
          street_address: string
          tax_number: string | null
          updated_at: string
          user_id: string
          verification_documents: Json | null
          verification_status: string
          website_url: string | null
        }
        Insert: {
          annual_revenue_range?: string | null
          business_description?: string | null
          business_email?: string | null
          business_name: string
          business_phone?: string | null
          business_registration_number?: string | null
          business_type: string
          city: string
          country?: string
          created_at?: string
          delivery_preferences?: Json | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          number_of_employees?: number | null
          postal_code: string
          preferred_categories?: string[] | null
          preferred_payment_methods?: string[] | null
          state_province: string
          street_address: string
          tax_number?: string | null
          updated_at?: string
          user_id: string
          verification_documents?: Json | null
          verification_status?: string
          website_url?: string | null
        }
        Update: {
          annual_revenue_range?: string | null
          business_description?: string | null
          business_email?: string | null
          business_name?: string
          business_phone?: string | null
          business_registration_number?: string | null
          business_type?: string
          city?: string
          country?: string
          created_at?: string
          delivery_preferences?: Json | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          number_of_employees?: number | null
          postal_code?: string
          preferred_categories?: string[] | null
          preferred_payment_methods?: string[] | null
          state_province?: string
          street_address?: string
          tax_number?: string | null
          updated_at?: string
          user_id?: string
          verification_documents?: Json | null
          verification_status?: string
          website_url?: string | null
        }
        Relationships: []
      }
      calendar_availability: {
        Row: {
          block_reason: string | null
          created_at: string
          date: string
          end_time: string
          id: string
          is_blocked: boolean
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          start_time: string
          updated_at: string
        }
        Insert: {
          block_reason?: string | null
          created_at?: string
          date: string
          end_time: string
          id?: string
          is_blocked?: boolean
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          start_time: string
          updated_at?: string
        }
        Update: {
          block_reason?: string | null
          created_at?: string
          date?: string
          end_time?: string
          id?: string
          is_blocked?: boolean
          provider_id?: string
          provider_type?: Database["public"]["Enums"]["provider_type"]
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      calendar_sync_settings: {
        Row: {
          created_at: string
          google_access_token: string | null
          google_calendar_id: string | null
          google_refresh_token: string | null
          id: string
          last_sync_at: string | null
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          sync_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          google_access_token?: string | null
          google_calendar_id?: string | null
          google_refresh_token?: string | null
          id?: string
          last_sync_at?: string | null
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          sync_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          google_access_token?: string | null
          google_calendar_id?: string | null
          google_refresh_token?: string | null
          id?: string
          last_sync_at?: string | null
          provider_id?: string
          provider_type?: Database["public"]["Enums"]["provider_type"]
          sync_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          sender_email: string
          sender_name: string
          sender_user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          sender_email: string
          sender_name: string
          sender_user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          provider_id?: string
          provider_type?: Database["public"]["Enums"]["provider_type"]
          sender_email?: string
          sender_name?: string
          sender_user_id?: string | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          billing_address: string | null
          billing_email: string
          billing_name: string
          created_at: string
          currency: string
          due_date: string | null
          id: string
          invoice_data: Json | null
          invoice_number: string
          invoice_type: string
          payment_date: string | null
          payment_id: string | null
          payment_provider: string | null
          related_id: string | null
          status: string
          supplier_id: string | null
          tax_amount: number | null
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          billing_address?: string | null
          billing_email: string
          billing_name: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          invoice_data?: Json | null
          invoice_number: string
          invoice_type: string
          payment_date?: string | null
          payment_id?: string | null
          payment_provider?: string | null
          related_id?: string | null
          status?: string
          supplier_id?: string | null
          tax_amount?: number | null
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          billing_address?: string | null
          billing_email?: string
          billing_name?: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          invoice_data?: Json | null
          invoice_number?: string
          invoice_type?: string
          payment_date?: string | null
          payment_id?: string | null
          payment_provider?: string | null
          related_id?: string | null
          status?: string
          supplier_id?: string | null
          tax_amount?: number | null
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          created_at: string
          id: string
          is_from_provider: boolean
          is_read: boolean
          message: string
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          sender_email: string
          sender_name: string
          sender_user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_from_provider?: boolean
          is_read?: boolean
          message: string
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          sender_email: string
          sender_name: string
          sender_user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_from_provider?: boolean
          is_read?: boolean
          message?: string
          provider_id?: string
          provider_type?: Database["public"]["Enums"]["provider_type"]
          sender_email?: string
          sender_name?: string
          sender_user_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          business_id: string
          created_at: string
          delivery_address: string | null
          delivery_date: string | null
          id: string
          notes: string | null
          order_number: string
          payment_status: string
          quote_request_id: string | null
          status: string
          supplier_id: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          delivery_address?: string | null
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number: string
          payment_status?: string
          quote_request_id?: string | null
          status?: string
          supplier_id: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          delivery_address?: string | null
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          payment_status?: string
          quote_request_id?: string | null
          status?: string
          supplier_id?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_quote_request_id_fkey"
            columns: ["quote_request_id"]
            isOneToOne: false
            referencedRelation: "quote_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          billing_name: string | null
          card_brand: string | null
          card_exp_month: number | null
          card_exp_year: number | null
          card_last4: string | null
          created_at: string
          id: string
          is_default: boolean
          provider: string
          provider_payment_method_id: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          billing_name?: string | null
          card_brand?: string | null
          card_exp_month?: number | null
          card_exp_year?: number | null
          card_last4?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          provider: string
          provider_payment_method_id: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_name?: string | null
          card_brand?: string | null
          card_exp_month?: number | null
          card_exp_year?: number | null
          card_last4?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          provider?: string
          provider_payment_method_id?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          notification_type: string
          related_invoice_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          notification_type: string
          related_invoice_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          notification_type?: string
          related_invoice_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      paystack_transactions: {
        Row: {
          amount: number
          billing_cycle: string | null
          created_at: string
          currency: string
          id: string
          metadata: Json | null
          payment_type: string
          paystack_response: Json | null
          plan_id: string | null
          plan_name: string | null
          reference: string
          status: string
          supplier_id: string | null
          updated_at: string
          user_id: string
          verified_at: string | null
        }
        Insert: {
          amount: number
          billing_cycle?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json | null
          payment_type: string
          paystack_response?: Json | null
          plan_id?: string | null
          plan_name?: string | null
          reference: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          amount?: number
          billing_cycle?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json | null
          payment_type?: string
          paystack_response?: Json | null
          plan_id?: string | null
          plan_name?: string | null
          reference?: string
          status?: string
          supplier_id?: string | null
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      pricing_rules: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string | null
          id: string
          is_active: boolean
          key: string
          service_type: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          key: string
          service_type: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          key?: string
          service_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          first_name: string
          id: string
          last_name: string
          phone: string | null
          profile_image_url: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          first_name: string
          id?: string
          last_name: string
          phone?: string | null
          profile_image_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          phone?: string | null
          profile_image_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          banner_image_url: string | null
          banner_link_url: string | null
          clicks: number
          created_at: string
          end_date: string
          id: string
          impressions: number
          is_active: boolean
          price_paid: number
          promotion_type: string
          start_date: string
          supplier_id: string
          updated_at: string
        }
        Insert: {
          banner_image_url?: string | null
          banner_link_url?: string | null
          clicks?: number
          created_at?: string
          end_date: string
          id?: string
          impressions?: number
          is_active?: boolean
          price_paid: number
          promotion_type: string
          start_date?: string
          supplier_id: string
          updated_at?: string
        }
        Update: {
          banner_image_url?: string | null
          banner_link_url?: string | null
          clicks?: number
          created_at?: string
          end_date?: string
          id?: string
          impressions?: number
          is_active?: boolean
          price_paid?: number
          promotion_type?: string
          start_date?: string
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "supplier_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_requests: {
        Row: {
          business_id: string | null
          company_name: string | null
          created_at: string | null
          id: string
          message: string
          product_categories: string[] | null
          requester_email: string
          requester_name: string
          requester_phone: string | null
          status: string | null
          supplier_id: string
          updated_at: string | null
        }
        Insert: {
          business_id?: string | null
          company_name?: string | null
          created_at?: string | null
          id?: string
          message: string
          product_categories?: string[] | null
          requester_email: string
          requester_name: string
          requester_phone?: string | null
          status?: string | null
          supplier_id: string
          updated_at?: string | null
        }
        Update: {
          business_id?: string | null
          company_name?: string | null
          created_at?: string | null
          id?: string
          message?: string
          product_categories?: string[] | null
          requester_email?: string
          requester_name?: string
          requester_phone?: string | null
          status?: string | null
          supplier_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_requests_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "supplier_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_analytics: {
        Row: {
          active_subscriptions: number
          bulk_order_revenue: number
          created_at: string
          currency: string
          date: string
          id: string
          promotion_revenue: number
          subscription_revenue: number
          total_revenue: number
          transaction_count: number
        }
        Insert: {
          active_subscriptions?: number
          bulk_order_revenue?: number
          created_at?: string
          currency?: string
          date: string
          id?: string
          promotion_revenue?: number
          subscription_revenue?: number
          total_revenue?: number
          transaction_count?: number
        }
        Update: {
          active_subscriptions?: number
          bulk_order_revenue?: number
          created_at?: string
          currency?: string
          date?: string
          id?: string
          promotion_revenue?: number
          subscription_revenue?: number
          total_revenue?: number
          transaction_count?: number
        }
        Relationships: []
      }
      saved_suppliers: {
        Row: {
          business_id: string
          created_at: string
          id: string
          notes: string | null
          supplier_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          notes?: string | null
          supplier_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          supplier_id?: string
        }
        Relationships: []
      }
      service_bookings: {
        Row: {
          assigned_provider_id: string | null
          cancellation_reason: string | null
          city: string
          country: string
          created_at: string
          currency: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          customer_user_id: string | null
          duration_minutes: number
          final_price: number | null
          id: string
          latitude: number | null
          longitude: number | null
          notes: string | null
          parent_booking_id: string | null
          postal_code: string | null
          preferred_provider_id: string | null
          price_estimate: number
          recurrence: Database["public"]["Enums"]["booking_recurrence"]
          scheduled_date: string
          scheduled_time: string
          service_details: Json
          service_type: Database["public"]["Enums"]["home_service_type"]
          state_province: string
          status: Database["public"]["Enums"]["service_booking_status"]
          street_address: string
          updated_at: string
        }
        Insert: {
          assigned_provider_id?: string | null
          cancellation_reason?: string | null
          city: string
          country?: string
          created_at?: string
          currency?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          customer_user_id?: string | null
          duration_minutes?: number
          final_price?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          parent_booking_id?: string | null
          postal_code?: string | null
          preferred_provider_id?: string | null
          price_estimate?: number
          recurrence?: Database["public"]["Enums"]["booking_recurrence"]
          scheduled_date: string
          scheduled_time: string
          service_details?: Json
          service_type: Database["public"]["Enums"]["home_service_type"]
          state_province: string
          status?: Database["public"]["Enums"]["service_booking_status"]
          street_address: string
          updated_at?: string
        }
        Update: {
          assigned_provider_id?: string | null
          cancellation_reason?: string | null
          city?: string
          country?: string
          created_at?: string
          currency?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          customer_user_id?: string | null
          duration_minutes?: number
          final_price?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          parent_booking_id?: string | null
          postal_code?: string | null
          preferred_provider_id?: string | null
          price_estimate?: number
          recurrence?: Database["public"]["Enums"]["booking_recurrence"]
          scheduled_date?: string
          scheduled_time?: string
          service_details?: Json
          service_type?: Database["public"]["Enums"]["home_service_type"]
          state_province?: string
          status?: Database["public"]["Enums"]["service_booking_status"]
          street_address?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_bookings_parent_booking_id_fkey"
            columns: ["parent_booking_id"]
            isOneToOne: false
            referencedRelation: "service_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      service_provider_profiles: {
        Row: {
          accepted_payment_methods: string[] | null
          annual_turnover_range: string | null
          availability_calendar: Json | null
          business_registration_number: string | null
          certifications: string[] | null
          city: string
          company_description: string | null
          company_email: string | null
          company_name: string
          company_phone: string | null
          company_type: string
          contact_person_name: string | null
          contact_person_title: string | null
          country: string
          created_at: string
          established_year: number | null
          facebook_url: string | null
          hourly_rate: number | null
          id: string
          instagram_url: string | null
          is_premium: boolean | null
          is_verified: boolean | null
          latitude: number | null
          linkedin_url: string | null
          longitude: number | null
          minimum_service_fee: number | null
          number_of_employees: number | null
          operating_hours: Json | null
          overall_rating: number | null
          postal_code: string
          profile_clicks: number | null
          profile_images: Json | null
          profile_views: number | null
          public_listing_consent: boolean
          quote_requests: number | null
          rejection_reason: string | null
          response_time_hours: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          service_areas: string[] | null
          service_categories: string[] | null
          service_radius_km: number | null
          state_province: string
          street_address: string
          tax_number: string | null
          tiktok_url: string | null
          total_jobs: number | null
          twitter_url: string | null
          updated_at: string
          user_id: string
          verification_documents: Json | null
          verification_status: string
          verification_submitted_at: string | null
          website_url: string | null
          whatsapp_number: string | null
        }
        Insert: {
          accepted_payment_methods?: string[] | null
          annual_turnover_range?: string | null
          availability_calendar?: Json | null
          business_registration_number?: string | null
          certifications?: string[] | null
          city: string
          company_description?: string | null
          company_email?: string | null
          company_name: string
          company_phone?: string | null
          company_type: string
          contact_person_name?: string | null
          contact_person_title?: string | null
          country?: string
          created_at?: string
          established_year?: number | null
          facebook_url?: string | null
          hourly_rate?: number | null
          id?: string
          instagram_url?: string | null
          is_premium?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          linkedin_url?: string | null
          longitude?: number | null
          minimum_service_fee?: number | null
          number_of_employees?: number | null
          operating_hours?: Json | null
          overall_rating?: number | null
          postal_code: string
          profile_clicks?: number | null
          profile_images?: Json | null
          profile_views?: number | null
          public_listing_consent?: boolean
          quote_requests?: number | null
          rejection_reason?: string | null
          response_time_hours?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_areas?: string[] | null
          service_categories?: string[] | null
          service_radius_km?: number | null
          state_province: string
          street_address: string
          tax_number?: string | null
          tiktok_url?: string | null
          total_jobs?: number | null
          twitter_url?: string | null
          updated_at?: string
          user_id: string
          verification_documents?: Json | null
          verification_status?: string
          verification_submitted_at?: string | null
          website_url?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          accepted_payment_methods?: string[] | null
          annual_turnover_range?: string | null
          availability_calendar?: Json | null
          business_registration_number?: string | null
          certifications?: string[] | null
          city?: string
          company_description?: string | null
          company_email?: string | null
          company_name?: string
          company_phone?: string | null
          company_type?: string
          contact_person_name?: string | null
          contact_person_title?: string | null
          country?: string
          created_at?: string
          established_year?: number | null
          facebook_url?: string | null
          hourly_rate?: number | null
          id?: string
          instagram_url?: string | null
          is_premium?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          linkedin_url?: string | null
          longitude?: number | null
          minimum_service_fee?: number | null
          number_of_employees?: number | null
          operating_hours?: Json | null
          overall_rating?: number | null
          postal_code?: string
          profile_clicks?: number | null
          profile_images?: Json | null
          profile_views?: number | null
          public_listing_consent?: boolean
          quote_requests?: number | null
          rejection_reason?: string | null
          response_time_hours?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_areas?: string[] | null
          service_categories?: string[] | null
          service_radius_km?: number | null
          state_province?: string
          street_address?: string
          tax_number?: string | null
          tiktok_url?: string | null
          total_jobs?: number | null
          twitter_url?: string | null
          updated_at?: string
          user_id?: string
          verification_documents?: Json | null
          verification_status?: string
          verification_submitted_at?: string | null
          website_url?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      service_provider_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          id: string
          is_verified: boolean | null
          provider_id: string
          provider_response: string | null
          rating: number
          responded_at: string | null
          reviewer_email: string | null
          reviewer_name: string
          updated_at: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          id?: string
          is_verified?: boolean | null
          provider_id: string
          provider_response?: string | null
          rating: number
          responded_at?: string | null
          reviewer_email?: string | null
          reviewer_name: string
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          id?: string
          is_verified?: boolean | null
          provider_id?: string
          provider_response?: string | null
          rating?: number
          responded_at?: string | null
          reviewer_email?: string | null
          reviewer_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_provider_reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_provider_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string | null
          features: Json
          id: string
          is_active: boolean | null
          name: string
          price_annual: number
          price_monthly: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          features: Json
          id?: string
          is_active?: boolean | null
          name: string
          price_annual: number
          price_monthly: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          features?: Json
          id?: string
          is_active?: boolean | null
          name?: string
          price_annual?: number
          price_monthly?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      supplier_products: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          id: string
          images: Json | null
          is_available: boolean | null
          minimum_order_quantity: number | null
          name: string
          price: number | null
          price_unit: string | null
          supplier_id: string
          updated_at: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          description?: string | null
          id?: string
          images?: Json | null
          is_available?: boolean | null
          minimum_order_quantity?: number | null
          name: string
          price?: number | null
          price_unit?: string | null
          supplier_id: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          images?: Json | null
          is_available?: boolean | null
          minimum_order_quantity?: number | null
          name?: string
          price?: number | null
          price_unit?: string | null
          supplier_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "supplier_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_profiles: {
        Row: {
          accepted_payment_methods: string[] | null
          annual_turnover_range: string | null
          business_registration_number: string | null
          certifications: string[] | null
          city: string
          company_description: string | null
          company_email: string | null
          company_name: string
          company_phone: string | null
          company_type: string
          contact_person_name: string | null
          contact_person_title: string | null
          country: string
          created_at: string
          delivery_options: string[] | null
          established_year: number | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          is_premium: boolean | null
          is_verified: boolean | null
          latitude: number | null
          lead_time_days: number | null
          linkedin_url: string | null
          longitude: number | null
          minimum_order_value: number | null
          number_of_employees: number | null
          operating_hours: Json | null
          overall_rating: number | null
          postal_code: string
          product_categories: string[] | null
          profile_clicks: number | null
          profile_images: Json | null
          profile_views: number | null
          public_listing_consent: boolean
          quote_requests: number | null
          rejection_reason: string | null
          response_time_hours: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          service_areas: string[] | null
          service_radius_km: number | null
          state_province: string
          street_address: string
          tax_number: string | null
          tiktok_url: string | null
          total_orders: number | null
          twitter_url: string | null
          updated_at: string
          user_id: string
          verification_documents: Json | null
          verification_status: string
          verification_submitted_at: string | null
          website_url: string | null
          whatsapp_number: string | null
        }
        Insert: {
          accepted_payment_methods?: string[] | null
          annual_turnover_range?: string | null
          business_registration_number?: string | null
          certifications?: string[] | null
          city: string
          company_description?: string | null
          company_email?: string | null
          company_name: string
          company_phone?: string | null
          company_type: string
          contact_person_name?: string | null
          contact_person_title?: string | null
          country?: string
          created_at?: string
          delivery_options?: string[] | null
          established_year?: number | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_premium?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          lead_time_days?: number | null
          linkedin_url?: string | null
          longitude?: number | null
          minimum_order_value?: number | null
          number_of_employees?: number | null
          operating_hours?: Json | null
          overall_rating?: number | null
          postal_code: string
          product_categories?: string[] | null
          profile_clicks?: number | null
          profile_images?: Json | null
          profile_views?: number | null
          public_listing_consent?: boolean
          quote_requests?: number | null
          rejection_reason?: string | null
          response_time_hours?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_areas?: string[] | null
          service_radius_km?: number | null
          state_province: string
          street_address: string
          tax_number?: string | null
          tiktok_url?: string | null
          total_orders?: number | null
          twitter_url?: string | null
          updated_at?: string
          user_id: string
          verification_documents?: Json | null
          verification_status?: string
          verification_submitted_at?: string | null
          website_url?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          accepted_payment_methods?: string[] | null
          annual_turnover_range?: string | null
          business_registration_number?: string | null
          certifications?: string[] | null
          city?: string
          company_description?: string | null
          company_email?: string | null
          company_name?: string
          company_phone?: string | null
          company_type?: string
          contact_person_name?: string | null
          contact_person_title?: string | null
          country?: string
          created_at?: string
          delivery_options?: string[] | null
          established_year?: number | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_premium?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          lead_time_days?: number | null
          linkedin_url?: string | null
          longitude?: number | null
          minimum_order_value?: number | null
          number_of_employees?: number | null
          operating_hours?: Json | null
          overall_rating?: number | null
          postal_code?: string
          product_categories?: string[] | null
          profile_clicks?: number | null
          profile_images?: Json | null
          profile_views?: number | null
          public_listing_consent?: boolean
          quote_requests?: number | null
          rejection_reason?: string | null
          response_time_hours?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_areas?: string[] | null
          service_radius_km?: number | null
          state_province?: string
          street_address?: string
          tax_number?: string | null
          tiktok_url?: string | null
          total_orders?: number | null
          twitter_url?: string | null
          updated_at?: string
          user_id?: string
          verification_documents?: Json | null
          verification_status?: string
          verification_submitted_at?: string | null
          website_url?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      supplier_reviews: {
        Row: {
          business_id: string | null
          comment: string | null
          created_at: string | null
          id: string
          is_verified: boolean | null
          rating: number
          responded_at: string | null
          reviewer_email: string | null
          reviewer_name: string
          supplier_id: string
          supplier_response: string | null
          updated_at: string | null
        }
        Insert: {
          business_id?: string | null
          comment?: string | null
          created_at?: string | null
          id?: string
          is_verified?: boolean | null
          rating: number
          responded_at?: string | null
          reviewer_email?: string | null
          reviewer_name: string
          supplier_id: string
          supplier_response?: string | null
          updated_at?: string | null
        }
        Update: {
          business_id?: string | null
          comment?: string | null
          created_at?: string | null
          id?: string
          is_verified?: boolean | null
          rating?: number
          responded_at?: string | null
          reviewer_email?: string | null
          reviewer_name?: string
          supplier_id?: string
          supplier_response?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_reviews_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_reviews_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "supplier_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_requests: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          request_type: string
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          request_type?: string
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          request_type?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_interactions: {
        Row: {
          booking_id: string | null
          conversation_id: string | null
          created_at: string
          id: string
          interaction_date: string
          interaction_type: string
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          quote_request_id: string | null
          user_email: string
          user_id: string | null
          user_name: string
        }
        Insert: {
          booking_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          interaction_date?: string
          interaction_type: string
          provider_id: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          quote_request_id?: string | null
          user_email: string
          user_id?: string | null
          user_name: string
        }
        Update: {
          booking_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          interaction_date?: string
          interaction_type?: string
          provider_id?: string
          provider_type?: Database["public"]["Enums"]["provider_type"]
          quote_request_id?: string | null
          user_email?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: []
      }
      user_payment_preferences: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          is_enabled: boolean
          metadata: Json | null
          provider: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          is_enabled?: boolean
          metadata?: Json | null
          provider: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          is_enabled?: boolean
          metadata?: Json | null
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          auto_renew: boolean | null
          billing_cycle: string
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string | null
          end_date: string
          id: string
          next_payment_date: string | null
          payment_provider: string | null
          paystack_subscription_code: string | null
          paystack_subscription_id: string | null
          peach_registration_id: string | null
          plan_id: string
          start_date: string | null
          status: string
          supplier_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          auto_renew?: boolean | null
          billing_cycle: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          end_date: string
          id?: string
          next_payment_date?: string | null
          payment_provider?: string | null
          paystack_subscription_code?: string | null
          paystack_subscription_id?: string | null
          peach_registration_id?: string | null
          plan_id: string
          start_date?: string | null
          status?: string
          supplier_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          auto_renew?: boolean | null
          billing_cycle?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          end_date?: string
          id?: string
          next_payment_date?: string | null
          payment_provider?: string | null
          paystack_subscription_code?: string | null
          paystack_subscription_id?: string | null
          peach_registration_id?: string | null
          plan_id?: string
          start_date?: string | null
          status?: string
          supplier_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_subscriptions_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "supplier_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_distance: {
        Args: { lat1: number; lat2: number; lon1: number; lon2: number }
        Returns: number
      }
      check_subscription_limits: {
        Args: {
          p_check_type: string
          p_current_count?: number
          p_user_id: string
        }
        Returns: boolean
      }
      generate_invoice_number: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      update_revenue_analytics: {
        Args: {
          p_amount: number
          p_currency?: string
          p_date: string
          p_type: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      booking_recurrence: "once_off" | "weekly" | "biweekly"
      booking_status:
        | "pending"
        | "accepted"
        | "rejected"
        | "rescheduled"
        | "cancelled"
        | "completed"
      home_service_type: "cleaning" | "gardening" | "handyman"
      provider_type: "supplier" | "service_provider"
      service_booking_status:
        | "draft"
        | "pending_payment"
        | "paid"
        | "provider_assigned"
        | "confirmed"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "refunded"
        | "disputed"
        | "no_show"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      booking_recurrence: ["once_off", "weekly", "biweekly"],
      booking_status: [
        "pending",
        "accepted",
        "rejected",
        "rescheduled",
        "cancelled",
        "completed",
      ],
      home_service_type: ["cleaning", "gardening", "handyman"],
      provider_type: ["supplier", "service_provider"],
      service_booking_status: [
        "draft",
        "pending_payment",
        "paid",
        "provider_assigned",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
        "refunded",
        "disputed",
        "no_show",
      ],
    },
  },
} as const
