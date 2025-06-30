"use client"

import { Chatbox } from "@/components/main/chatbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function FinAIPage() {
  return (
    <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)]">
      <h1 className="text-3xl font-bold text-[#036704] mb-2">FinAI Assistant</h1>

      <Tabs defaultValue="general" className="flex flex-col flex-grow">
        <TabsList className="grid w-full grid-cols-3 mb-4 bg-muted">
          <TabsTrigger value="general" className="data-[state=active]:bg-[#036704] data-[state=active]:text-white">
            General
          </TabsTrigger>
          <TabsTrigger value="goals" className="data-[state=active]:bg-[#036704] data-[state=active]:text-white">
            Goals AI
          </TabsTrigger>
          <TabsTrigger value="insights" className="data-[state=active]:bg-[#036704] data-[state=active]:text-white">
            Insights AI
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="flex-grow">
          <Chatbox placeholder="Ask FinAI anything about your finances..." />
        </TabsContent>
        <TabsContent value="goals" className="flex-grow">
          <Chatbox
            placeholder="Discuss your financial goals..."
            initialMessages={[{ id: "1", text: "Welcome to Goals AI! How can I help you plan?", sender: "ai" }]}
          />
        </TabsContent>
        <TabsContent value="insights" className="flex-grow">
          <Chatbox
            placeholder="Get deeper insights into your spending..."
            initialMessages={[{ id: "1", text: "Insights AI here. What would you like to analyze?", sender: "ai" }]}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
