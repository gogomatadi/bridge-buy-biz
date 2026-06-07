import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, ArrowLeft, Truck, Wrench } from 'lucide-react';
import RegistrationForm from '@/components/RegistrationForm';

const Register = () => {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState<'supplier' | 'service_provider' | null>(null);

  const handleRegistrationSuccess = () => {
    navigate('/auth?tab=signin&message=Registration successful! Please sign in to continue.');
  };

  if (!selectedType) {
    return (
      <div className="min-h-screen bg-category-bg flex items-center justify-center p-4">
        <div className="w-full max-w-4xl">
          {/* Header */}
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center text-primary hover:text-primary-hover mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to SupplyLink
            </Link>
            <div className="flex items-center justify-center space-x-2 mb-4">
              <Building2 className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold text-primary">SupplyLink</span>
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Choose Your Account Type</h1>
            <p className="text-muted-foreground">
              Join our marketplace as a supplier or service provider
            </p>
          </div>

          {/* Registration Type Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setSelectedType('supplier')}>
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <Truck className="h-16 w-16 text-primary" />
                </div>
                <CardTitle className="text-xl">Register as Supplier</CardTitle>
                <CardDescription className="text-center">
                  Perfect for manufacturers, distributors, wholesalers looking to reach more customers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>List your products and services</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>Receive orders from businesses</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>Manage inventory and pricing</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>Expand your customer base</span>
                  </div>
                </div>
                <Button className="w-full mt-6" onClick={() => setSelectedType('supplier')}>
                  Register as Supplier
                </Button>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setSelectedType('service_provider')}>
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <Wrench className="h-16 w-16 text-primary" />
                </div>
                <CardTitle className="text-xl">Register as Service Provider</CardTitle>
                <CardDescription className="text-center">
                  Perfect for plumbers, electricians, cleaners, and other on-demand service professionals
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>List your services and rates</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>Receive job requests</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>Manage your schedule</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-secondary rounded-full"></div>
                    <span>Build your reputation</span>
                  </div>
                </div>
                <Button className="w-full mt-6" onClick={() => setSelectedType('service_provider')}>
                  Register as Service Provider
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Footer */}
          <div className="text-center mt-8">
            <p className="text-muted-foreground">
              Already have an account?{' '}
              <Link to="/auth" className="text-primary hover:text-primary-hover font-medium">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-category-bg py-8 px-4">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center space-x-4 mb-4">
          <Button
            variant="ghost"
            onClick={() => setSelectedType(null)}
            className="flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Account Types
          </Button>
          <Link to="/" className="inline-flex items-center text-primary hover:text-primary-hover">
            <Building2 className="h-6 w-6 mr-2" />
            SupplyLink
          </Link>
        </div>
      </div>

      <RegistrationForm type={selectedType} onSuccess={handleRegistrationSuccess} />
    </div>
  );
};

export default Register;