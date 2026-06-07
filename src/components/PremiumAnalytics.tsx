import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Eye, MousePointer, MessageSquare, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface PremiumAnalyticsProps {
  supplierId: string;
  profileViews: number;
  profileClicks: number;
  quoteRequests: number;
  averageRating: number;
}

const PremiumAnalytics = ({
  supplierId,
  profileViews,
  profileClicks,
  quoteRequests,
  averageRating,
}: PremiumAnalyticsProps) => {
  const [reviewsData, setReviewsData] = useState<any[]>([]);
  
  useEffect(() => {
    fetchReviewsDistribution();
  }, [supplierId]);

  const fetchReviewsDistribution = async () => {
    const { data } = await supabase
      .from('supplier_reviews')
      .select('rating')
      .eq('supplier_id', supplierId);

    if (data) {
      const distribution = [
        { name: '5 Stars', value: data.filter(r => r.rating === 5).length, fill: 'hsl(var(--success))' },
        { name: '4 Stars', value: data.filter(r => r.rating === 4).length, fill: 'hsl(var(--primary))' },
        { name: '3 Stars', value: data.filter(r => r.rating === 3).length, fill: 'hsl(var(--accent))' },
        { name: '2 Stars', value: data.filter(r => r.rating === 2).length, fill: 'hsl(var(--muted))' },
        { name: '1 Star', value: data.filter(r => r.rating === 1).length, fill: 'hsl(var(--destructive))' },
      ];
      setReviewsData(distribution.filter(d => d.value > 0));
    }
  };

  const engagementData = [
    { name: 'Profile Views', value: profileViews, color: 'hsl(var(--primary))' },
    { name: 'Profile Clicks', value: profileClicks, color: 'hsl(var(--success))' },
    { name: 'Quote Requests', value: quoteRequests, color: 'hsl(var(--accent))' },
  ];

  const conversionRate = profileViews > 0 
    ? ((profileClicks / profileViews) * 100).toFixed(1)
    : '0';

  const quoteConversionRate = profileViews > 0
    ? ((quoteRequests / profileViews) * 100).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      {/* Key Metrics Overview */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Click-Through Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversionRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              Views to clicks conversion
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-accent" />
              Quote Conversion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{quoteConversionRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              Views to quote requests
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Eye className="h-4 w-4 text-success" />
              Engagement Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round((profileViews * 0.3 + profileClicks * 0.5 + quoteRequests * 0.2))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Based on all interactions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Engagement Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Engagement Overview</CardTitle>
          <CardDescription>
            Your profile's performance metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={engagementData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
              />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {engagementData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Reviews Distribution */}
      {reviewsData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Reviews Distribution</CardTitle>
            <CardDescription>
              Breakdown of your ratings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={reviewsData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    dataKey="value"
                  >
                    {reviewsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col justify-center space-y-3">
                {reviewsData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: item.fill }}
                      />
                      <span className="text-sm">{item.name}</span>
                    </div>
                    <span className="text-sm font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Performance Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Tips</CardTitle>
          <CardDescription>
            Suggestions to improve your profile engagement
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {parseFloat(conversionRate) < 5 && (
            <div className="p-3 rounded-lg bg-muted">
              <p className="text-sm font-medium mb-1">Improve Your Click-Through Rate</p>
              <p className="text-xs text-muted-foreground">
                Add more profile images and detailed product descriptions to encourage visitors to contact you.
              </p>
            </div>
          )}
          {quoteRequests === 0 && (
            <div className="p-3 rounded-lg bg-muted">
              <p className="text-sm font-medium mb-1">Get Your First Quote Request</p>
              <p className="text-xs text-muted-foreground">
                Make sure your contact information is complete and response time is clearly stated.
              </p>
            </div>
          )}
          {averageRating < 4 && (
            <div className="p-3 rounded-lg bg-muted">
              <p className="text-sm font-medium mb-1">Boost Your Rating</p>
              <p className="text-xs text-muted-foreground">
                Respond promptly to reviews and address customer concerns to improve your reputation.
              </p>
            </div>
          )}
          {parseFloat(conversionRate) >= 5 && quoteRequests > 5 && averageRating >= 4 && (
            <div className="p-3 rounded-lg bg-success/10 border border-success/20">
              <p className="text-sm font-medium mb-1 text-success">Great Performance!</p>
              <p className="text-xs text-muted-foreground">
                Your profile is performing well. Keep engaging with customers and maintaining quality service.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PremiumAnalytics;
