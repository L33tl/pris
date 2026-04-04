import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { formatDateTime } from '@/lib/utils'
import { Send, User, Clock, FileText } from 'lucide-react'
import toast from 'react-hot-toast'

interface Message {
  id: string
  sender_id: string
  receiver_id: string
  subject: string
  body: string
  is_read: boolean
  created_at: string
  sender_name: string
  receiver_name: string
  related_record_id?: string
}

interface MessageThreadProps {
  recipientId?: string
  initialSubject?: string
  relatedRecordId?: string
}

export default function MessageThread({ 
  recipientId, 
  initialSubject = '', 
  relatedRecordId 
}: MessageThreadProps) {
  const { user } = useAuthStore()
  const [messages, setMessages] = useState<Message[]>([])
  const [recipients, setRecipients] = useState<any[]>([])
  const [selectedRecipient, setSelectedRecipient] = useState(recipientId || '')
  const [newMessage, setNewMessage] = useState({
    subject: initialSubject,
    body: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchRecipients()
    if (selectedRecipient) {
      fetchMessages()
    }
  }, [selectedRecipient])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchRecipients = async () => {
    try {
      let query = supabase
        .from('profiles')
        .select('id, full_name, role, specialization')
        .neq('id', user?.id)

      const { data, error } = await query.order('full_name')

      if (error) throw error
      setRecipients(data || [])
    } catch (error) {
      console.error('Error fetching recipients:', error)
      toast.error('Failed to load recipients')
    }
  }

  const fetchMessages = async () => {
    if (!selectedRecipient || !user) return

    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!sender_id(full_name),
          receiver:profiles!receiver_id(full_name)
        `)
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${selectedRecipient}),and(sender_id.eq.${selectedRecipient},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true })

      if (error) throw error

      const formattedMessages = data.map(msg => ({
        ...msg,
        sender_name: msg.sender?.full_name || 'Unknown',
        receiver_name: msg.receiver?.full_name || 'Unknown',
      }))

      setMessages(formattedMessages)

      // Mark messages as read
      const unreadMessages = formattedMessages.filter(
        msg => msg.receiver_id === user.id && !msg.is_read
      )
      
      if (unreadMessages.length > 0) {
        const messageIds = unreadMessages.map(msg => msg.id)
        await supabase
          .from('messages')
          .update({ is_read: true })
          .in('id', messageIds)
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
      toast.error('Failed to load messages')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendMessage = async () => {
    if (!selectedRecipient || !newMessage.body.trim() || !user) {
      toast.error('Please select a recipient and enter a message')
      return
    }

    setIsSending(true)
    try {
      const messageData = {
        sender_id: user.id,
        receiver_id: selectedRecipient,
        subject: newMessage.subject || 'No subject',
        body: newMessage.body,
        related_record_id: relatedRecordId,
        is_read: false,
      }

      const { error } = await supabase
        .from('messages')
        .insert(messageData)

      if (error) throw error

      // Refresh messages
      await fetchMessages()
      
      // Clear form
      setNewMessage({
        subject: '',
        body: '',
      })

      toast.success('Message sent successfully')
    } catch (error: any) {
      console.error('Error sending message:', error)
      toast.error(error.message || 'Failed to send message')
    } finally {
      setIsSending(false)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const getRecipientName = () => {
    const recipient = recipients.find(r => r.id === selectedRecipient)
    return recipient ? `${recipient.full_name} (${recipient.role})` : 'Select a recipient'
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Messages</CardTitle>
          <CardDescription>
            Secure communication with healthcare providers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                <User className="inline h-4 w-4 mr-1" />
                Select Recipient
              </label>
              <select
                className="w-full p-2 border rounded-md"
                value={selectedRecipient}
                onChange={(e) => setSelectedRecipient(e.target.value)}
              >
                <option value="">Choose a recipient...</option>
                {recipients.map(recipient => (
                  <option key={recipient.id} value={recipient.id}>
                    {recipient.full_name} - {recipient.role} {recipient.specialization ? `(${recipient.specialization})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedRecipient && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Subject</label>
                  <Input
                    value={newMessage.subject}
                    onChange={(e) => setNewMessage(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="Message subject"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Message</label>
                  <Textarea
                    value={newMessage.body}
                    onChange={(e) => setNewMessage(prev => ({ ...prev, body: e.target.value }))}
                    placeholder="Type your message here..."
                    rows={4}
                  />
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSendMessage} disabled={isSending || !newMessage.body.trim()}>
                    <Send className="h-4 w-4 mr-2" />
                    {isSending ? 'Sending...' : 'Send Message'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedRecipient && (
        <Card>
          <CardHeader>
            <CardTitle>Conversation with {getRecipientName()}</CardTitle>
            <CardDescription>
              {messages.length} message{messages.length !== 1 ? 's' : ''} in this thread
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-gray-500">Loading messages...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No messages yet</p>
                <p className="text-sm text-gray-400 mt-1">
                  Start the conversation by sending a message above
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[400px] overflow-y-auto p-2">
                {messages.map(message => {
                  const isOwnMessage = message.sender_id === user?.id
                  
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg p-4 ${
                          isOwnMessage
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-gray-100 dark:bg-gray-800'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span className="font-medium">
                              {isOwnMessage ? 'You' : message.sender_name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm opacity-80">
                            <Clock className="h-3 w-3" />
                            {formatDateTime(message.created_at)}
                          </div>
                        </div>
                        
                        {message.subject && message.subject !== 'No subject' && (
                          <p className="font-medium mb-2">{message.subject}</p>
                        )}
                        
                        <p className="whitespace-pre-wrap">{message.body}</p>
                        
                        {message.related_record_id && (
                          <div className="mt-3 pt-3 border-t border-opacity-50">
                            <p className="text-sm opacity-80">
                              Related to medical record: {message.related_record_id}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}