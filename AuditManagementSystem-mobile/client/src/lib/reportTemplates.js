// Supported report sections and reusable formats. All sections have a renderer.
export const REPORT_SECTIONS=['Header & Audit Reference','Header','Introduction & Background','Objectives & Scope','Methodology','Key Findings Summary','Findings & Analysis','Risk Rating','Department Responses','Recommendations','Annexure: Checklist Status','Compliance Summary','Observation-wise Status','Ageing Analysis','Escalations','Benchmark Scores','Trend Analysis','Risk Ratings','Recommended Audit Plan','Plan Overview','Coverage by Department','Resource Allocation','Risk-Based Selection Rationale']
export const SECTION_PRESETS={
 Executive:['Header & Audit Reference','Objectives & Scope','Key Findings Summary','Risk Rating','Recommendations'],
 Detailed:['Header & Audit Reference','Introduction & Background','Objectives & Scope','Methodology','Findings & Analysis','Department Responses','Recommendations','Annexure: Checklist Status'],
 Compliance:['Header','Compliance Summary','Observation-wise Status','Ageing Analysis','Escalations'],
 Performance:['Header','Benchmark Scores','Trend Analysis','Risk Ratings','Recommended Audit Plan'],
 Planning:['Header','Plan Overview','Coverage by Department','Resource Allocation','Risk-Based Selection Rationale']
}
export function validateTemplateSections(sections,previous=[]){
 if(!Array.isArray(sections)||!sections.length||sections.some(s=>typeof s!=='string'||!s.trim()))throw Error('Select at least one report section.')
 if(new Set(sections).size!==sections.length)throw Error('A report section can appear only once.')
 if(sections.some(s=>!REPORT_SECTIONS.includes(s)&&!previous.includes(s)))throw Error('Choose a supported report section from the library.')
 return sections
}
