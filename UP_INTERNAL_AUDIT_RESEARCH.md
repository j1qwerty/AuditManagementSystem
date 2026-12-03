# Uttar Pradesh Internal Accounts and Audit: research and prototype mapping

## Primary sources
- [UP Finance Department, Vitt Path 2011, internal audit section, pp. 340–344](https://budget.up.nic.in/vittapath/pdfs/28P328-343.pdf). Historical government orders and internal audit committee model.
- [Directorate transfer circular, 31 May 2025](https://upidadv.up.gov.in/upload/PublicationRequest/169390/Adobe%20Scan%2031%20May%202025638843130590873394.pdf). Confirms Director, Additional Director, audit, accounts and assistant accounts officer cadres and district/office postings.
- [NIC district portals](https://uttarpradesh.s3waas.gov.in/) and [Government directory: districts](https://igod.gov.in/sg/UP/E042/organizations). 75 districts; [Sultanpur administrative chart](https://sultanpur.nic.in/organisation-chart/) confirms 18 divisions.
- [Government department directory](https://igod.gov.in/sg/UP/E003/organizations), [directorates](https://igod.gov.in/sg/UP/E004/organizations), [UP e-office dashboard](https://uplc.up.gov.in/en/eoffice-dashboard), [Nivesh Mitra departments](https://www.niveshmitra.up.gov.in/information/departments). Department existence, not a complete audit jurisdiction register.
- Directorate website: https://upiaad.up.gov.in (not accessible during research).

## Audit workflow
1. Departmental internal audit officer prepares risk-based annual calendar for Director approval.
2. Audit staff examine records under departmental audit supervision; check receipts, expenditure, cash, payroll, inventory and relevant financial controls.
3. Findings are communicated and reports issued. Audited offices provide record-based replies, corrective actions and recovery details where applicable.
4. Ordinary Part II(B) objections are monitored by a Head of Department-led subcommittee (monthly); serious Part II(A) objections are reviewed by a Secretary-led departmental internal audit committee (quarterly).
5. Directorate analyzes quarterly progress and irregularities and routes state-level reporting through the State Internal Auditor. State-level committee monitors compliance.
6. Government-directed special audits are also within the described remit.

The 2011 guidance cites orders dated 15 January 2003, 20 October 2003, 19 May 2003 and 3 November 2004. Verify current amendments, exact report templates, approval and disposal powers before implementing mandatory committee workflows. CAG external audit and Local Fund Audit are not interchangeable with this directorate.

## Prototype data and roles
The shared master holds 75 district names grouped into 18 divisions; custom districts are supported. Users have district, department, designation and office/posting. Department units can use the same master. Designations are not new RBAC roles; existing permissions are retained, and suggested role mappings in the synthetic directory are only illustrative. No authority is inferred from a designation string. The seed directory includes 20 example department/office groups, district treasury and district administration units, and fictional accounts for all districts. The additional directory is not an official staffing or jurisdiction list. No real employee names or contacts are copied. Existing local workspaces can add the fixtures via Users & Roles without resetting.

## Questions for requirements gathering
- Actual sanctioned office list, department-wise auditee register, district/division assignments and responsibility boundaries.
- Whether accounts cadre staff are app users and whether they submit or only review records.
- Who approves annual plans, signs reports, verifies replies, settles ordinary and serious paras and closes the audit.
- Exact Part II(A)/II(B) classification, committee agenda, minutes and disposal evidence.
- State, departmental, divisional, district and office-level data access rules; delegated broadcast authority.
- Quarterly return deadlines and current prescribed formats.
