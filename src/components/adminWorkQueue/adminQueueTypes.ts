import type {User} from 'firebase/auth'
export type Token=()=>Promise<string>
export type AdminWorkQueueProps={getToken:Token;ownerGraphUser?:User;onUnavailable:()=>void;initialView?:'map'|'todo';view?:'map'|'todo';onViewChange?:(view:'map'|'todo')=>void;allowTaskForm?:boolean}
