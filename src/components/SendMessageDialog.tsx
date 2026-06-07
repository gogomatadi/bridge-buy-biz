import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { MessageCircle, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const messageSchema = z.object({
  sender_name: z.string().min(2, 'Name is required'),
  sender_email: z.string().email('Valid email is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

type MessageFormData = z.infer<typeof messageSchema>;

interface SendMessageDialogProps {
  providerId: string;
  providerName: string;
  providerType: 'supplier' | 'service_provider';
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SendMessageDialog: React.FC<SendMessageDialogProps> = ({
  providerId,
  providerName,
  providerType,
  open,
  onOpenChange,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<MessageFormData>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      sender_name: '',
      sender_email: '',
      message: '',
    },
  });

  const onSubmit = async (data: MessageFormData) => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Create or update conversation
      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .eq('sender_email', data.sender_email)
        .eq('provider_id', providerId)
        .eq('provider_type', providerType)
        .single();

      let conversationId: string;

      if (existingConvo) {
        conversationId = existingConvo.id;
        await supabase
          .from('conversations')
          .update({ last_message_at: new Date().toISOString() })
          .eq('id', conversationId);
      } else {
        const { data: newConvo, error: convoError } = await supabase
          .from('conversations')
          .insert({
            sender_email: data.sender_email,
            sender_name: data.sender_name,
            sender_user_id: user?.id || null,
            provider_id: providerId,
            provider_type: providerType,
          })
          .select()
          .single();

        if (convoError) throw convoError;
        conversationId = newConvo.id;
      }

      // Insert message
      const { error: messageError } = await supabase
        .from('messages')
        .insert({
          sender_name: data.sender_name,
          sender_email: data.sender_email,
          sender_user_id: user?.id || null,
          provider_id: providerId,
          provider_type: providerType,
          message: data.message,
          is_from_provider: false,
        });

      if (messageError) throw messageError;

      // Record interaction for review eligibility
      const { error: interactionError } = await supabase
        .from('user_interactions')
        .insert({
          user_email: data.sender_email,
          user_name: data.sender_name,
          user_id: user?.id || null,
          provider_id: providerId,
          provider_type: providerType,
          interaction_type: 'message',
          conversation_id: conversationId,
        });

      if (interactionError) console.error('Interaction tracking error:', interactionError);

      toast({
        title: "Message sent!",
        description: `Your message has been sent to ${providerName}. They will respond via email.`,
      });

      form.reset();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error sending message",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            Send Message
          </DialogTitle>
          <DialogDescription>
            Start a conversation with {providerName}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="sender_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sender_email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Email *</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="john@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Hi, I'm interested in your services..."
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading} className="flex-1">
                {isLoading ? 'Sending...' : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Message
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default SendMessageDialog;
