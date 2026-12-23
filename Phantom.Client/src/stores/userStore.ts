import { create } from "zustand";
interface UserState {
    name: string;
}

export const useUserStore = create<UserState>(() => ({
    name: ""
}))