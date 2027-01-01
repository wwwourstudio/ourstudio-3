// This module is imported only after explicit blueprint selection.
import header from './project-audit-header.json'
import first from './project-audit-branch-1.json'
import second from './project-audit-branch-2.json'
import third from './project-audit-branch-3.json'
import fourth from './project-audit-branch-4.json'
export const auditBlueprint={graphs:[{parent:header.parent,graph:{...header.graph,children:[first,second,third,fourth]}}]}
