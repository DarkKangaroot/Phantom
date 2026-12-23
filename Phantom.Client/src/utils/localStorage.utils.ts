
export const getLocalStorage = (key: string): string | null => {
    return localStorage.getItem(key);
}

export const setLocalStorage = (key: string, value: string) => {
    localStorage.setItem(key, value);
}

export const removeLocalStorage = (key: string) => {
    localStorage.removeItem(key);
}

export const clearLocalStorage = () => {
    const theme: string = localStorage.getItem("vueuse-color-scheme")!;
    localStorage.clear()

    localStorage.setItem("vueuse-color-scheme", theme);
}