import { create } from "zustand";

interface ChatState {
  selectedConversationId: string | null;
  isSidebarOpen: boolean;
  isContextPanelOpen: boolean;

  setSelectedConversation: (id: string | null) => void;
  toggleSidebar: () => void;
  toggleContextPanel: () => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  selectedConversationId: null,
  isSidebarOpen: true,
  isContextPanelOpen: false,

  setSelectedConversation: (id) => set({ selectedConversationId: id }),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  toggleContextPanel: () => set((s) => ({ isContextPanelOpen: !s.isContextPanelOpen })),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
}));
