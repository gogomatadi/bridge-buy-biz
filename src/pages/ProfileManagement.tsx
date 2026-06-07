import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Building2, User, Save, ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import ProfileImageUpload from '@/components/ProfileImageUpload';

interface ProfileData {
  id: string;
  type: 'supplier' | 'service_provider';
  company_name: string;
  company_description: string | null;
  company_phone: string | null;
  company_email: string | null;
  website_url: string | null;
  whatsapp_number: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  twitter_url: string | null;
  linkedin_url: string | null;
  profile_images: string[];
}

const ProfileManagement = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      // Check supplier profile first
      const { data: supplierData } = await supabase
        .from('supplier_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (supplierData) {
        setProfileData({
          id: supplierData.id,
          type: 'supplier',
          company_name: supplierData.company_name,
          company_description: supplierData.company_description,
          company_phone: supplierData.company_phone,
          company_email: supplierData.company_email,
          website_url: supplierData.website_url,
          whatsapp_number: supplierData.whatsapp_number,
          facebook_url: supplierData.facebook_url,
          instagram_url: supplierData.instagram_url,
          tiktok_url: supplierData.tiktok_url,
          twitter_url: supplierData.twitter_url,
          linkedin_url: supplierData.linkedin_url,
          profile_images: Array.isArray(supplierData.profile_images) ? (supplierData.profile_images as string[]) : [],
        });
        setLoading(false);
        return;
      }

      // Check service provider profile
      const { data: providerData } = await supabase
        .from('service_provider_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (providerData) {
        setProfileData({
          id: providerData.id,
          type: 'service_provider',
          company_name: providerData.company_name,
          company_description: providerData.company_description,
          company_phone: providerData.company_phone,
          company_email: providerData.company_email,
          website_url: providerData.website_url,
          whatsapp_number: providerData.whatsapp_number,
          facebook_url: providerData.facebook_url,
          instagram_url: providerData.instagram_url,
          tiktok_url: providerData.tiktok_url,
          twitter_url: providerData.twitter_url,
          linkedin_url: providerData.linkedin_url,
          profile_images: Array.isArray(providerData.profile_images) ? (providerData.profile_images as string[]) : [],
        });
        setLoading(false);
        return;
      }

      // No profile found
      toast({
        title: "No profile found",
        description: "Please complete your registration first",
        variant: "destructive",
      });
      navigate('/register');

    } catch (error: any) {
      console.error('Error fetching profile:', error);
      toast({
        title: "Error loading profile",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBasicInfo = async () => {
    if (!profileData) return;

    try {
      setSaving(true);

      const tableName = profileData.type === 'supplier' 
        ? 'supplier_profiles' 
        : 'service_provider_profiles';

      const { error } = await supabase
        .from(tableName)
        .update({
          company_description: profileData.company_description,
          company_phone: profileData.company_phone,
          company_email: profileData.company_email,
          website_url: profileData.website_url,
        })
        .eq('id', profileData.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Basic information updated successfully",
      });

    } catch (error: any) {
      console.error('Error saving:', error);
      toast({
        title: "Save failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSocialMedia = async () => {
    if (!profileData) return;

    try {
      setSaving(true);

      const tableName = profileData.type === 'supplier' 
        ? 'supplier_profiles' 
        : 'service_provider_profiles';

      const { error } = await supabase
        .from(tableName)
        .update({
          whatsapp_number: profileData.whatsapp_number,
          facebook_url: profileData.facebook_url,
          instagram_url: profileData.instagram_url,
          tiktok_url: profileData.tiktok_url,
          twitter_url: profileData.twitter_url,
          linkedin_url: profileData.linkedin_url,
        })
        .eq('id', profileData.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Social media links updated successfully",
      });

    } catch (error: any) {
      console.error('Error saving:', error);
      toast({
        title: "Save failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleImagesUpdate = (images: string[]) => {
    if (profileData) {
      setProfileData({ ...profileData, profile_images: images });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-8">
          <div className="text-center">Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!profileData) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate('/supplier-dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Profile Management</h1>
              <p className="text-muted-foreground">Manage your business profile and images</p>
            </div>
          </div>

          <Tabs defaultValue="basic" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="images">Images</TabsTrigger>
              <TabsTrigger value="social">Social Media</TabsTrigger>
            </TabsList>

            {/* Basic Information */}
            <TabsContent value="basic" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Basic Information
                  </CardTitle>
                  <CardDescription>
                    Update your business contact details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Company Name</Label>
                    <Input 
                      value={profileData.company_name}
                      disabled
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground">Company name cannot be changed</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Company Description</Label>
                    <Textarea
                      id="description"
                      value={profileData.company_description || ''}
                      onChange={(e) => setProfileData({ ...profileData, company_description: e.target.value })}
                      rows={4}
                      placeholder="Describe your business..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Company Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={profileData.company_phone || ''}
                        onChange={(e) => setProfileData({ ...profileData, company_phone: e.target.value })}
                        placeholder="+27 XX XXX XXXX"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Company Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={profileData.company_email || ''}
                        onChange={(e) => setProfileData({ ...profileData, company_email: e.target.value })}
                        placeholder="contact@company.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website">Website URL</Label>
                    <Input
                      id="website"
                      type="url"
                      value={profileData.website_url || ''}
                      onChange={(e) => setProfileData({ ...profileData, website_url: e.target.value })}
                      placeholder="https://www.yourwebsite.com"
                    />
                  </div>

                  <Button onClick={handleSaveBasicInfo} disabled={saving}>
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Profile Images */}
            <TabsContent value="images">
              <ProfileImageUpload
                profileId={profileData.id}
                profileType={profileData.type}
                currentImages={profileData.profile_images}
                onImagesUpdate={handleImagesUpdate}
              />
            </TabsContent>

            {/* Social Media */}
            <TabsContent value="social" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Social Media Links</CardTitle>
                  <CardDescription>
                    Connect your social media accounts to your profile
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="whatsapp">WhatsApp Number</Label>
                    <Input
                      id="whatsapp"
                      type="tel"
                      value={profileData.whatsapp_number || ''}
                      onChange={(e) => setProfileData({ ...profileData, whatsapp_number: e.target.value })}
                      placeholder="+27XXXXXXXXX"
                    />
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label htmlFor="facebook">Facebook URL</Label>
                    <Input
                      id="facebook"
                      type="url"
                      value={profileData.facebook_url || ''}
                      onChange={(e) => setProfileData({ ...profileData, facebook_url: e.target.value })}
                      placeholder="https://facebook.com/yourpage"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="instagram">Instagram URL</Label>
                    <Input
                      id="instagram"
                      type="url"
                      value={profileData.instagram_url || ''}
                      onChange={(e) => setProfileData({ ...profileData, instagram_url: e.target.value })}
                      placeholder="https://instagram.com/yourprofile"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tiktok">TikTok URL</Label>
                    <Input
                      id="tiktok"
                      type="url"
                      value={profileData.tiktok_url || ''}
                      onChange={(e) => setProfileData({ ...profileData, tiktok_url: e.target.value })}
                      placeholder="https://tiktok.com/@yourprofile"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="twitter">Twitter/X URL</Label>
                    <Input
                      id="twitter"
                      type="url"
                      value={profileData.twitter_url || ''}
                      onChange={(e) => setProfileData({ ...profileData, twitter_url: e.target.value })}
                      placeholder="https://twitter.com/yourprofile"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="linkedin">LinkedIn URL</Label>
                    <Input
                      id="linkedin"
                      type="url"
                      value={profileData.linkedin_url || ''}
                      onChange={(e) => setProfileData({ ...profileData, linkedin_url: e.target.value })}
                      placeholder="https://linkedin.com/company/yourcompany"
                    />
                  </div>

                  <Button onClick={handleSaveSocialMedia} disabled={saving}>
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ProfileManagement;
