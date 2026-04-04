import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Search, Send, User, Clock, Mail } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { formatDateTime } from '@/lib/utils'
import MessageThread from '@/components/messages/MessageThread'

interface Message {
  id: string
  sender_id: string
  sender_name: string
  sender_role: string
  receiver_id: string
  receiver_name: string
  subject: string
  body: string
  is_read: boolean
  created_at: string
  related_record_id?: string
  related_record_title?: string
}

interface Conversation {
  doctor_id: string
  doctor_name: string
  doctor_specialization?: string
  last_message: Message
  unread_count: number
}

export default function PatientMessages() {
  const { user } = useAuthStore()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [newMessage, setNewMessage] = useState('')

  const fetchConversations = async () => {
    if (!user) return

    try {
      setIsLoading(true)
      
      // Fetch messages where patient is sender or receiver
      const { data: messagesData, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey(full_name, role, specialization),
          receiver:profiles!messages_receiver_id_fkey(full_name, role)
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Group messages by doctor
      const conversationsMap = new Map<string, Conversation>()
      
      messagesData?.forEach(msg => {
        // Determine the other participant (doctor)
        const isSender = msg.sender_id === user.id
        const doctor = isSender ? msg.receiver : msg.sender
        const doctorId = isSender ? msg.receiver_id : msg.sender_id
        
        if (doctor?.role !== 'doctor') return // Only show conversations with doctors
        
        if (!conversationsMap.has(doctorId)) {
          conversationsMap.set(doctorId, {
            doctor_id: doctorId,
            doctor_name: doctor.full_name,
            doctor_specialization: doctor.specialization,
            last_message: {
              id: msg.id,
              sender_id: msg.sender_id,
              sender_name: msg.sender?.full_name || 'Unknown',
              sender_role: msg.sender?.role || 'unknown',
              receiver_id: msg.receiver_id,
              receiver_name: msg.receiver?.full_name || 'Unknown',
              subject: msg.subject,
              body: msg.body,
              is_read: msg.is_read,
              created_at: msg.created_at,
              related_record_id: msg.related_record_id
            },
            unread_count: 0
          })
        }
        
        const conversation = conversationsMap.get(doctorId)!
        // Update unread count
        if (!msg.is_read && msg.sender_id !== user.id) {
          conversation.unread_count++
        }
        // Update last message if this one is newer
        if (new Date(msg.created_at) > new Date(conversation.last_message.created_at)) {
          conversation.last_message = {
            id: msg.id,
            sender_id: msg.sender_id,
            sender_name: msg.sender?.full_name || 'Unknown',
            sender_role: msg.sender?.role || 'unknown',
            receiver_id: msg.receiver_id,
            receiver_name: msg.receiver?.full_name || 'Unknown',
            subject: msg.subject,
            body: msg.body,
            is_read: msg.is_read,
            created_at: msg.created_at,
            related_record_id: msg.related_record_id
          }
        }
      })

      setConversations(Array.from(conversationsMap.values()))
      
      // Select first conversation if none selected
      if (!selectedConversation && conversationsMap.size > 0) {
        const firstDoctorId = Array.from(conversationsMap.keys())[0]
        setSelectedConversation(firstDoctorId)
      }
    } catch (error) {
      console.error('Error fetching conversations:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchConversations()
  }, [user])

  const filteredConversations = conversations.filter(conv =>
    conv.doctor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.last_message.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.last_message.body.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const selectedDoctor = selectedConversation 
    ? conversations.find(c => c.doctor_id === selectedConversation)
    : null

  const handleSendMessage = async () => {
    if (!user || !selectedConversation || !newMessage.trim()) return

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: selectedConversation,
          subject: 'New Message',
          body: newMessage.trim(),
          is_read: false
        })

      if (error) throw error

      setNewMessage('')
      fetchConversations() // Refresh conversations
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Messages</h1>
          <p className="text-muted-foreground">
            Communicate securely with your healthcare providers
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Conversations sidebar */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Conversations</CardTitle>
            <CardDescription>
              {conversations.length} doctor{conversations.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-8">
                <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No conversations</h3>
                <p className="text-muted-foreground">
                  {searchQuery ? 'No conversations match your search' : 'You have no messages yet'}
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {filteredConversations.map(conversation => (
                  <button
                    key={conversation.doctor_id}
                    onClick={() => setSelectedConversation(conversation.doctor_id)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedConversation === conversation.doctor_id
                        ? 'bg-primary/10 border border-primary/20'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium truncate">
                            {conversation.doctor_name}
                          </span>
                          {conversation.doctor_specialization && (
                            <Badge variant="outline" className="text-xs">
                              {conversation.doctor_specialization}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {conversation.last_message.subject}
                        </p>
                        <p className="text-xs text-muted-foreground truncate mt-1">
                          {conversation.last_message.body.substring(0, 60)}...
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(conversation.last_message.created_at)}
                          </span>
                        </div>
                      </div>
                      {conversation.unread_count > 0 && (
                        <Badge className="ml-2">
                          {conversation.unread_count}
                        </Badge>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Message thread */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              {selectedDoctor ? `Messages with ${selectedDoctor.doctor_name}` : 'Select a conversation'}
            </CardTitle>
            <CardDescription>
              {selectedDoctor?.doctor_specialization && (
                <Badge variant="outline">{selectedDoctor.doctor_specialization}</Badge>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedConversation && selectedDoctor ? (
              <>
                <MessageThread
                  participantId={selectedConversation}
                  participantName={selectedDoctor.doctor_name}
                  participantRole="doctor"
                  currentUserId={user?.id || ''}
                  currentUserRole="patient"
                />
                
                {/* New message input */}
                <div className="border-t pt-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Type your message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          handleSendMessage()
                        }
                      }}
                      className="flex-1"
                    />
                    <Button onClick={handleSendMessage} disabled={!newMessage.trim()}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No conversation selected</h3>
                <p className="text-muted-foreground">
                  Select a conversation from the list to view messages
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}