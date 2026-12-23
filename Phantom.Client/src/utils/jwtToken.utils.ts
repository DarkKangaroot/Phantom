

import { jwtDecode  } from "jwt-decode";
export const ACCESS_TOKEN_KEY = "access_token"
export const REFRESH_TOKEN_KEY = "refresh_token"
export const checkToken = (): boolean => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    let decodedToken: any
    if(token){
        decodedToken = jwtDecode(token);
        
        if(decodedToken.exp){
            if(decodedToken.exp < new Date().getTime() / 1000){
                return false;
            }
        }
        return true; 
    }
    return false;
}
export const getDecodedPayloadByKey = (key: string): string | null => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    let decodedToken: any;
    if(token){
        decodedToken = jwtDecode(token);
        
        if(key in decodedToken){
            return decodedToken[key];
        }
        
    }
    return null;
}