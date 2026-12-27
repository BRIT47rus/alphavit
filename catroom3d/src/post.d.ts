export function cardFor(id:string): {id:string; name:string; title:string; task:string; zone:string; route:string} | undefined;
export function roomUrl(id?:string):string;
export const zones: Readonly<Record<string, string>>;
