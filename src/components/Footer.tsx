import React from 'react';
import { Building2, Mail, Phone, MapPin } from 'lucide-react';
import { FaTiktok, FaFacebook } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Building2 className="h-6 w-6" />
              <span className="text-xl font-heading font-bold">SupplyLink</span>
            </div>
            <p className="text-primary-foreground/80">
              Connecting businesses with trusted suppliers and service providers. 
              Source products and book services with ease.
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center space-x-2">
                <Mail className="h-4 w-4" />
                <span>hello@supplylink.com</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="h-4 w-4" />
                <span>+1 (555) 123-4567</span>
              </div>
            </div>
            <div className="flex items-center space-x-4 mt-4">
              <a
                href="https://www.tiktok.com/@supplylink"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-foreground hover:text-accent transition-colors"
                aria-label="TikTok"
              >
                <FaTiktok className="h-6 w-6" />
              </a>
              <a
                href="https://www.facebook.com/supplylink"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-foreground hover:text-accent transition-colors"
                aria-label="Facebook"
              >
                <FaFacebook className="h-6 w-6" />
              </a>
            </div>
          </div>

          {/* For Buyers */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">For Buyers</h3>
            <ul className="space-y-2 text-primary-foreground/80">
              <li><a href="/suppliers" className="hover:text-accent transition-colors">Browse Suppliers</a></li>
              <li><a href="/providers" className="hover:text-accent transition-colors">Service on Demand</a></li>
              <li><a href="/dashboard" className="hover:text-accent transition-colors">Business Dashboard</a></li>
              <li><a href="/register" className="hover:text-accent transition-colors">Register Business</a></li>
            </ul>
          </div>

          {/* For Suppliers & Service Providers */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">For Suppliers & Service Providers</h3>
            <ul className="space-y-2 text-primary-foreground/80">
              <li><a href="/register" className="hover:text-accent transition-colors">Become a Supplier</a></li>
              <li><a href="/register" className="hover:text-accent transition-colors">Become a Service Provider</a></li>
              <li><a href="/supplier-dashboard" className="hover:text-accent transition-colors">Supplier Dashboard</a></li>
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Support &amp; Legal</h3>
            <ul className="space-y-2 text-primary-foreground/80">
              <li><a href="/contact" className="hover:text-accent transition-colors">Contact Support</a></li>
              <li><a href="/privacy" className="hover:text-accent transition-colors">Privacy Policy</a></li>
              <li><a href="/terms" className="hover:text-accent transition-colors">Terms of Service</a></li>
              <li><a href="/delete-account" className="hover:text-accent transition-colors">Delete Account &amp; Data</a></li>
              <li><a href="/auth" className="hover:text-accent transition-colors">Sign In</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-primary-foreground/20 mt-8 pt-8 text-center text-primary-foreground/60">
          <p>&copy; 2024 SupplyLink. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;