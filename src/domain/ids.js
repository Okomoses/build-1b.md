import { randomBytes } from "node:crypto";
export function newId() {
    return randomBytes(8).toString("hex");
}

export function newReference() {
    const safeChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789";
    const bytes = randomBytes(6);
    let code = " ";
    for(let i = 0; i < 6; i++){
        code += safeChars[bytes[i] % safeChars.length]; 
    }
return "BK- " + code;
    
}