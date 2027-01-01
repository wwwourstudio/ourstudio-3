// Project a narrowly named exact set of props without forwarding the entire workspace scope.
export function selectWorkspaceProps<T,K extends keyof T>(scope:T,...keys:K[]):Pick<T,K>{
 return Object.fromEntries(keys.map(key=>[key,scope[key]])) as Pick<T,K>
}
