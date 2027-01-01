import type {MatrixGraphCommand} from '../matrixGraphDraft'
export type SiteBlueprintSpec=Extract<MatrixGraphCommand,{kind:'create'}>['spec']
export type InitializeProjectBlueprint={kind:'initialize-baseline';version:'site-blueprint.v1';parent:string;featureIds:string[]}
export type ProjectGraphCommand=MatrixGraphCommand|InitializeProjectBlueprint
