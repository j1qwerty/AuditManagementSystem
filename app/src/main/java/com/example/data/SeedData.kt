package com.example.data

object SeedData {

    fun users(): List<UserEntity> = listOf(
        UserEntity("u_admin", "Arjun Verma", "arjun.verma@auditms.in", "admin", "System Administrator", "System Administrator", null, "Lucknow", 0xFF70428A),
        UserEntity("u_director", "Dr. Meena Sharma", "meena.sharma@auditms.in", "director", "Audit Director", "Audit Director", null, "Lucknow", 0xFFB45309),
        UserEntity("u_cao", "Rajesh Kumar Singh", "rajesh.singh@auditms.in", "cao", "Chief Audit Officer", "Chief Audit Officer", null, "Lucknow", 0xFF0F766E),
        UserEntity("u_senior1", "Priya Yadav", "priya.yadav@auditms.in", "senior", "Senior Audit Officer", "Senior Audit Officer", null, "Lucknow", 0xFF036DC9),
        UserEntity("u_senior2", "Vikram Chauhan", "vikram.chauhan@auditms.in", "senior", "Senior Audit Officer", "Senior Audit Officer", null, "Lucknow", 0xFF0488FB),
        UserEntity("u_senior3", "Anita Singh", "anita.singh@auditms.in", "senior", "Senior Audit Officer", "Senior Audit Officer", null, "Lucknow", 0xFF0F766E),
        UserEntity("u_junior1", "Amit Kumar", "amit.kumar@auditms.in", "junior", "Junior Audit Officer", "Junior Audit Officer", null, "Lucknow", 0xFFB45309),
        UserEntity("u_junior2", "Neha Gupta", "neha.gupta@auditms.in", "junior", "Junior Audit Officer", "Junior Audit Officer", null, "Lucknow", 0xFFFF3381),
        UserEntity("u_junior3", "Rohit Mishra", "rohit.mishra@auditms.in", "junior", "Junior Audit Officer", "Junior Audit Officer", null, "Lucknow", 0xFF70428A),
        UserEntity("u_junior4", "Kavita Singh", "kavita.singh@auditms.in", "junior", "Junior Audit Officer", "Junior Audit Officer", null, "Lucknow", 0xFF0084FF),
        UserEntity("u_coord1", "Sunita Devi", "sunita.devi@auditms.in", "coordinator", "Department Coordinator", "Department Coordinator (HFW)", "d_hfw", "Lucknow", 0xFFFF66A1),
        UserEntity("u_coord2", "Deepak Kumar", "deepak.kumar@auditms.in", "coordinator", "Department Coordinator", "Department Coordinator (BED)", "d_bed", "Lucknow", 0xFFCC004E),
        UserEntity("u_coord3", "Ravi Prakash", "ravi.prakash@auditms.in", "coordinator", "Department Coordinator", "Department Coordinator (PWD)", "d_pwd", "Lucknow", 0xFF99003B)
    )

    fun departments(): List<DepartmentEntity> = listOf(
        DepartmentEntity("d_swf", "SWF", "Social Welfare", "Kavita Ram", "Director (Social Welfare)", 1840.0, 9800, "Scholarship Cell · Pension Directorate · Hostel Admin", 89),
        DepartmentEntity("d_pwd", "PWD", "Public Works Department", "Anil Kumar Yadav", "Engineer-in-Chief", 2890.0, 21400, "Roads & Bridges Wing · Buildings Wing · Design Cell", 84),
        DepartmentEntity("d_irr", "IRR", "Irrigation & Water Resources", "T. Damor", "Engineer-in-Chief", 1980.0, 24700, "Canal Wing · Drainage Wing · Flood Control Division", 79),
        DepartmentEntity("d_fin", "FIN", "Finance Department", "Sanjay Gupta", "Director (Finance)", 18600.0, 4120, "Directorate of Treasuries · Stamps & Registration · Budget Bureau", 74),
        DepartmentEntity("d_hfw", "HFW", "Health & Family Welfare", "Dr. S.K. Shukla", "Director (Health)", 3850.0, 68400, "Medical Health · Family Welfare · State Health Society", 72),
        DepartmentEntity("d_rdd", "RDD", "Rural Development", "L. Venkatesh", "Director (Rural Development)", 4230.0, 32800, "MGNREGA Cell · Panchayati Raj · Rural Roads Division", 68),
        DepartmentEntity("d_bed", "BED", "Basic Education", "Deepak Kumar", "Director (Basic Education)", 5620.0, 79200, "Basic Education · Mid-Day Meal Authority · Learning Mission", 66),
        DepartmentEntity("d_pol", "POL", "Police", "Bhanu Pratap Singh", "Director General", 2260.0, 124000, "CCTNS Cell · Modernisation Wing · Wireless Wing", 61),
        DepartmentEntity("d_agr", "AGR", "Agriculture", "Manoj Kumar Singh", "Director (Agriculture)", 1970.0, 15400, "Agriculture · Horticulture · Mandi Parishad", 55),
        DepartmentEntity("d_rev", "REV", "Revenue", "Sudhir Bobade", "Revenue Board Chair", 340.0, 28600, "Land Records · Consolidation · Stamps & Registration", 52),
        DepartmentEntity("d_urb", "URB", "Urban Development", "Prakash Chandra", "Director (Urban Development)", 2670.0, 18900, "Water Supply Division · Swachh Bharat Cell · Town Planning", 49),
        DepartmentEntity("d_sbm", "SBM", "Skill Development", "Anand Kumar", "Director (Skill Development)", 680.0, 4200, "ITI Administration · Apprenticeship Cell · Exam Cell", 38)
    )

    fun audits(): List<AuditEntity> {
        val now = System.currentTimeMillis()
        return listOf(
            AuditEntity(
                "a1", "FA-2026-001", "Financial Audit of Health & Family Welfare - FY 2025-26 Expenditure",
                "Financial", "d_hfw", "Health & Family Welfare", "2026-27", "In Progress", "High",
                "14 Nov 2026", "29 Dec 2026", "April 2025 – March 2026", "u_senior1", "Priya Yadav",
                "Vikram Chauhan (Co-lead), Amit Kumar, Neha Gupta", 8.5, 45,
                "Verify the correctness of expenditure, adherence to budget provisions, and proper adjustment of advances for FY 2025-26.",
                "Expenditure registers, vouchers, treasury reconciliations, utilisation certificates and advance ledgers across 25 DDOs in 5 districts.",
                72, 64, updatedAt = now - 1000L
            ),
            AuditEntity(
                "a2", "PA-2026-002", "Performance Audit of Mid-Day Meal Scheme - Coverage, Quality & Fund Flow",
                "Performance", "d_bed", "Basic Education", "2026-27", "In Progress", "High",
                "20 Nov 2026", "19 Jan 2027", "As per audit programme", "u_senior2", "Vikram Chauhan",
                "Neha Gupta (Co-lead), Rohit Mishra", 11.2, 60,
                "Evaluate whether the scheme achieved intended objectives economically, efficiently and effectively, and identify causes of shortfall.",
                "Scheme coverage, fund flow, beneficiary lists, physical infrastructure and outcome indicators across 6 sampled districts.",
                66, 56, updatedAt = now - 2000L
            ),
            AuditEntity(
                "a3", "CA-2026-003", "Compliance Audit of Tendering & Procurement for Road Works",
                "Compliance", "d_pwd", "Public Works Department", "2026-27", "In Progress", "Critical",
                "08 Nov 2026", "28 Dec 2026", "As per audit programme", "u_senior1", "Priya Yadav",
                "Amit Kumar (Co-lead), Kavita Singh, Anita Singh", 9.8, 50,
                "Examine compliance with applicable Acts, Financial Rules and departmental orders governing road works procurement and payments.",
                "Tender files, approval memos, measurement books, statutory registers and running account payment records.",
                84, 71, updatedAt = now - 3000L
            ),
            AuditEntity(
                "a4", "IA-2026-004", "IT Audit of CCTNS Platform and e-FIR System - Access & Audit Trails",
                "IT", "d_pol", "Police", "2026-27", "In Progress", "High",
                "26 Nov 2026", "05 Jan 2027", "As per audit programme", "u_senior3", "Anita Singh",
                "Rohit Mishra (Co-lead)", 7.4, 40,
                "Assess access controls, audit trails, data security and availability controls of the CCTNS & e-FIR system.",
                "System configuration, user provisioning logs, audit trail settings, backup records and DR drill reports.",
                61, 48, updatedAt = now - 4000L
            ),
            AuditEntity(
                "a5", "FoA-2026-005", "Forensic Audit of Post-Matric Scholarship Disbursement - Fraud Allegation",
                "Forensic", "d_swf", "Social Welfare", "2026-27", "In Progress", "Critical",
                "29 Oct 2026", "07 Jan 2027", "As per audit programme", "u_senior2", "Vikram Chauhan",
                "Amit Kumar (Co-lead), Kavita Singh", 15.6, 70,
                "Investigate alleged duplicate scholarship disbursement, establish the money trail, quantify financial impact and identify responsible officers.",
                "DBT bank statements, institute vendor records, student beneficiary databases, IP logs and physical verification.",
                91, 68, updatedAt = now - 5000L
            ),
            AuditEntity(
                "a12", "CA-2026-012", "Compliance Audit of Contractor Payments & Bank Guarantees",
                "Compliance", "d_irr", "Irrigation & Water Resources", "2026-27", "Under Review", "High",
                "29 Sep 2026", "18 Nov 2026", "As per audit programme", "u_senior1", "Priya Yadav",
                "Rohit Mishra (Co-lead)", 7.9, 50,
                "Verify recovery of mobilisation advances and validity of performance bank guarantees across ongoing irrigation contracts.",
                "Running account bills, mobilisation advance ledgers and performance guarantee registers.",
                70, 96, updatedAt = now - 6000L
            ),
            AuditEntity(
                "a8", "CA-2026-008", "Compliance Audit of Land Records Digitisation & Mutation Disposal",
                "Compliance", "d_rev", "Revenue", "2026-27", "In Progress", "Medium",
                "23 Nov 2026", "07 Jan 2027", "As per audit programme", "u_senior1", "Priya Yadav",
                "Neha Gupta (Co-lead)", 6.8, 45,
                "Assess mutation disposal compliance within 90-day statutory timelines and DSC integrity across tehsils.",
                "Mutation registers, digital signature certificate logs and e-District disposal timelines.",
                52, 50, updatedAt = now - 7000L
            ),
            AuditEntity(
                "a9", "IA-2026-009", "IT Audit of Kosh Treasury System - Security & Data Integrity",
                "IT", "d_fin", "Finance Department", "2026-27", "Scheduled", "High",
                "20 Dec 2026", "29 Jan 2027", "As per audit programme", "u_senior3", "Anita Singh",
                "Amit Kumar (Co-lead)", 8.8, 40,
                "Evaluate database encryption, privileged account reviews, and DR drill readiness of the Kosh Treasury System.",
                "Treasury application controls, database audit logs and disaster recovery logs.",
                74, 0, updatedAt = now - 8000L
            ),
            AuditEntity(
                "a6", "FA-2026-006", "Financial Audit of MGNREGA Expenditure - FY 2025-26",
                "Financial", "d_rdd", "Rural Development", "2026-27", "Planned", "High",
                "12 Jan 2027", "08 Mar 2027", "April 2025 – March 2026", "u_senior3", "Anita Singh",
                "Team allocation pending", 12.0, 55,
                "Audit wage and material ratio compliance, muster rolls and grant utilisation under MGNREGA.",
                "Block-level MGNREGA ledgers, PFMS wage batches and Gram Panchayat works.",
                68, 0, updatedAt = now - 9000L
            ),
            AuditEntity(
                "a7", "PA-2026-007", "Performance Audit of Kanya Sumangala Scheme - Beneficiary Outcomes",
                "Performance", "d_swf", "Social Welfare", "2026-27", "Completed", "Medium",
                "04 Sep 2026", "03 Nov 2026", "As per audit programme", "u_senior3", "Anita Singh",
                "Kavita Singh (Co-lead)", 9.0, 60,
                "Assess timely installment disbursement and Aadhaar seeding outcomes for 1.9 lakh beneficiaries.",
                "District DBT logs, beneficiary verification surveys and portal pendency data.",
                44, 100, updatedAt = now - 10000L
            ),
            AuditEntity(
                "a15", "PA-2026-015", "Performance Audit of Swachh Bharat Mission (Urban)",
                "Performance", "d_urb", "Urban Development", "2026-27", "Completed", "Medium",
                "10 Aug 2026", "14 Oct 2026", "As per audit programme", "u_senior2", "Vikram Chauhan",
                "Kavita Singh (Co-lead)", 9.4, 65,
                "Evaluate functionality of community toilet blocks, geo-tagging and O&M grant utilisation.",
                "80 sampled ULB community toilet sites, O&M grant ledgers and SBM portal assets.",
                42, 100, updatedAt = now - 11000L
            ),
            AuditEntity(
                "a16", "CA-2026-016", "Compliance Audit of Police Modernisation Fund Utilisation",
                "Compliance", "d_pol", "Police", "2026-27", "Closed", "Low",
                "21 Jun 2026", "05 Aug 2026", "As per audit programme", "u_senior3", "Anita Singh",
                "Neha Gupta (Co-lead)", 5.5, 45,
                "Verify utilisation of modernisation grants for vehicles, GPS units and wireless procurement.",
                "Store registers, procurement files and vehicle commissioning reports.",
                30, 100, updatedAt = now - 12000L
            ),
            AuditEntity(
                "a17", "FA-2026-017", "Financial Audit of Stamp & Registration Receipts - FY 2025-26",
                "Financial", "d_rev", "Revenue", "2026-27", "Scheduled", "Medium",
                "28 Dec 2026", "06 Feb 2027", "April 2025 – March 2026", "u_senior1", "Priya Yadav",
                "Kavita Singh (Co-lead)", 7.2, 40,
                "Reconcile stamp duty collections, e-Stamp receipts and sub-registrar deposits with treasury records.",
                "Sub-registrar receipt ledgers, treasury challans and circle rate valuation checks.",
                47, 0, updatedAt = now - 13000L
            ),
            AuditEntity(
                "a10", "FA-2026-010", "Financial Audit of Agriculture Subsidy Disbursement - FY 2025-26",
                "Financial", "d_agr", "Agriculture", "2026-27", "Planned", "Medium",
                "25 Jan 2027", "16 Mar 2027", "April 2025 – March 2026", "u_senior2", "Vikram Chauhan",
                "Team allocation pending", 10.5, 50,
                "Verify seed and farm machinery subsidy disbursements against eligible farmer registrations.",
                "DBT Agriculture portal batches, dealer invoices and field verification samples.",
                55, 0, updatedAt = now - 14000L
            ),
            AuditEntity(
                "a13", "FoA-2026-013", "Forensic Audit of Irrigation Contractor Payments - Shell Vendor Allegation",
                "Forensic", "d_irr", "Irrigation & Water Resources", "2026-27", "Planned", "High",
                "21 Feb 2027", "12 May 2027", "As per audit programme", null, "Unassigned",
                "Forensic Cell allocation pending", 18.0, 80,
                "Trace contractor payments and verify beneficial ownership of empanelled canal works vendors.",
                "Vendor KYC, GST filings, bank trail extracts and physical work verification.",
                88, 0, updatedAt = now - 15000L
            )
        )
    }

    fun checklists(): List<ChecklistItemEntity> {
        val templates = mapOf(
            "Financial" to listOf(
                "Budget & Allocation" to "Verify budget provision against sanctioned expenditure",
                "Budget & Allocation" to "Check re-appropriation approvals and limits",
                "Expenditure Verification" to "Vouch sampled vouchers with supporting documents",
                "Expenditure Verification" to "Reconcile DDO expenditure with treasury records",
                "Expenditure Verification" to "Verify advances and their timely adjustment",
                "Utilisation & Reporting" to "Verify utilisation certificates for grants-in-aid",
                "Assets & Stores" to "Verify stock registers and physical verification reports"
            ),
            "Performance" to listOf(
                "Planning & Targets" to "Review scheme objectives and approved targets",
                "Implementation" to "Assess coverage against eligible beneficiary list",
                "Implementation" to "Verify fund flow and release timelines",
                "Outcomes" to "Evaluate achievement of key performance indicators",
                "Outcomes" to "Conduct beneficiary verification survey",
                "Reporting" to "Verify monthly progress reports with source data"
            ),
            "Compliance" to listOf(
                "Legal Framework" to "Identify applicable Acts, Rules and Financial Rule provisions",
                "Legal Framework" to "Verify compliance with Procurement Rules 2020",
                "Process Compliance" to "Test tendering process for prescribed thresholds",
                "Process Compliance" to "Verify approval hierarchy for expenditures",
                "Process Compliance" to "Check maintenance of statutory registers",
                "Reporting" to "Review follow-up on previous audit observations"
            ),
            "IT" to listOf(
                "Access Control" to "Review user provisioning and de-provisioning process",
                "Access Control" to "Test password policy enforcement & shared credentials",
                "Audit Trail" to "Verify system audit logging coverage",
                "Audit Trail" to "Test log integrity and retention configuration",
                "Data Security" to "Review database encryption at rest",
                "Availability" to "Review uptime and DR drill records"
            ),
            "Forensic" to listOf(
                "Background" to "Understand allegation and scope of investigation",
                "Evidence" to "Preserve and hash digital evidence",
                "Evidence" to "Examine transaction trails and bank statements",
                "Evidence" to "Verify vendor credentials and registered addresses",
                "Analysis" to "Perform funds tracing and duplicate beneficiary analysis",
                "Reporting" to "Quantify financial impact and prepare evidentiary references"
            )
        )
        val out = mutableListOf<ChecklistItemEntity>()
        audits().forEach { audit ->
            val items = templates[audit.type].orEmpty()
            items.forEachIndexed { idx, (cat, label) ->
                val status = when {
                    audit.progress >= 100 -> "Completed"
                    audit.progress == 0 -> "Pending"
                    idx < (items.size * audit.progress) / 100 -> "Completed"
                    idx == (items.size * audit.progress) / 100 -> "In Progress"
                    else -> "Pending"
                }
                out += ChecklistItemEntity(
                    id = "${audit.id}_c${idx + 1}",
                    auditId = audit.id,
                    category = cat,
                    item = label,
                    status = status,
                    notes = if (status == "Completed") "Verified against records produced by the department." else "",
                    completedBy = if (status == "Completed") "Amit Kumar" else null,
                    completedAt = if (status == "Completed") "02 Dec 2026" else null
                )
            }
        }
        return out
    }

    fun workpapers(): List<WorkpaperEntity> {
        val defs = listOf(
            "WP-A-01" to "Audit programme & team allocation",
            "WP-B-02" to "Opening conference minutes",
            "WP-C-03" to "Sampling plan & sample list",
            "WP-D-04" to "Voucher testing & reconciliation sheet",
            "WP-E-05" to "Departmental replies & reconciliations",
            "WP-F-06" to "Summary of findings & closing conference"
        )
        val out = mutableListOf<WorkpaperEntity>()
        audits().forEach { audit ->
            val count = when {
                audit.progress >= 100 -> 6
                audit.progress >= 60 -> 5
                audit.progress >= 30 -> 3
                else -> 1
            }
            defs.take(count).forEachIndexed { i, (ref, title) ->
                val status = when {
                    audit.progress >= 100 -> "Approved"
                    i < count - 1 -> "Reviewed"
                    audit.progress > 0 -> "Submitted"
                    else -> "Draft"
                }
                out += WorkpaperEntity(
                    id = "${audit.id}_wp${i + 1}",
                    auditId = audit.id,
                    refCode = ref,
                    title = title,
                    preparedBy = audit.leadAuditorName,
                    status = status,
                    reviewedBy = if (status == "Reviewed" || status == "Approved") "Rajesh Kumar Singh (CAO)" else null,
                    date = "0${(i % 8) + 1} Dec 2026",
                    remarks = if (status == "Approved") "Documentation complete and verified." else "Filed in audit folder."
                )
            }
        }
        return out
    }

    fun evidence(): List<EvidenceEntity> {
        val names = listOf(
            "Voucher bundle (scanned, 40 pages)",
            "Treasury reconciliation statement",
            "Beneficiary sample list (Excel)",
            "Tender file - work order copy",
            "Minutes of entry conference"
        )
        val out = mutableListOf<EvidenceEntity>()
        audits().filter { it.progress > 0 }.forEach { audit ->
            val count = if (audit.progress >= 100) 4 else 3
            names.take(count).forEachIndexed { i, name ->
                out += EvidenceEntity(
                    id = "${audit.id}_ev${i + 1}",
                    auditId = audit.id,
                    name = name,
                    uploadedBy = if (i % 2 == 0) "Amit Kumar" else "Neha Gupta",
                    uploadedAt = "0${(i % 7) + 1} Dec 2026",
                    description = "Collected during fieldwork for ${audit.departmentName}. Source verified with departmental records branch.",
                    sizeBytes = 24_500L + i * 18_400L,
                    isCachedOffline = true
                )
            }
        }
        return out
    }

    fun comments(): List<AuditCommentEntity> = listOf(
        AuditCommentEntity("a1_cm1", "a1", "u_senior1", "Priya Yadav", "Opening conference done. The department has shared the first batch of utilisation certificates. Please start with the sampling plan.", "01 Dec 2026 · 11:15"),
        AuditCommentEntity("a1_cm2", "a1", "u_junior1", "Amit Kumar", "Received voucher registers for two districts. Cross-checking with Kosh treasury figures now.", "03 Dec 2026 · 15:40"),
        AuditCommentEntity("a3_cm1", "a3", "u_senior1", "Priya Yadav", "12 of 45 sampled road works had single responsive bids without justification memos. Raising Finding f02.", "02 Dec 2026 · 10:20"),
        AuditCommentEntity("a5_cm1", "a5", "u_senior2", "Vikram Chauhan", "DBT reconciliation flagged 214 duplicate student IDs across two districts. Preserving hashed extracts.", "04 Dec 2026 · 16:05")
    )

    fun findings(): List<FindingEntity> = listOf(
        FindingEntity("f01", "a3", "CA-2026-003", "d_pwd", "Public Works Department", "Payment of ₹86.50 lakh released without measurement book verification", "Procurement", "Critical", "Action Planned", 86.5, "Running account bill of ₹86.50 lakh (Shree Balaji Constructions) was paid without the assistant engineer countersigning the measurement book, violating Works Code para 3.12.", "Priya Yadav", "25 Nov 2026", "02 Dec 2026 (Overdue)", "Department Coordinator: Action taken note and AE countersignature inquiry initiated."),
        FindingEntity("f02", "a3", "CA-2026-003", "d_pwd", "Public Works Department", "Single-bidder tenders accepted in 12 of 45 sampled road works", "Procurement", "High", "Under Review", 0.0, "In 12 of 45 sampled works the tender was finalised with only one responsive bid, without the mandatory justification memo under Procurement Rules 2020.", "Priya Yadav", "19 Nov 2026", "17 Dec 2026", "Department Coordinator: Clarification memo submitted for CAO review."),
        FindingEntity("f03", "a3", "CA-2026-003", "d_pwd", "Public Works Department", "Tender finalisation delayed 63–147 days against prescribed 60 days", "Compliance", "Medium", "Open", 0.0, "Average tender-to-award time in the sample was 96 days against the prescribed ceiling of 60 days, delaying road work commencement.", "Priya Yadav", "21 Nov 2026", "24 Dec 2026", ""),
        FindingEntity("f04", "a5", "FoA-2026-005", "d_swf", "Social Welfare", "Duplicate scholarship disbursement to 214 students across two districts", "Fraud", "Critical", "Under Review", 42.8, "DBT trail shows 214 student IDs receiving the post-matric scholarship twice in the same quarter through different institute codes.", "Vikram Chauhan", "14 Nov 2026", "13 Dec 2026", "Department Coordinator: Recovery notices issued to concerned institutes."),
        FindingEntity("f05", "a5", "FoA-2026-005", "d_swf", "Social Welfare", "14% of sampled beneficiaries not traceable in institute admission records", "Fraud", "High", "Open", 0.0, "Physical verification of 350 sampled beneficiaries could not establish admission for 49 students; institutes asked to produce original registers.", "Vikram Chauhan", "27 Nov 2026", "29 Dec 2026", ""),
        FindingEntity("f06", "a1", "FA-2026-001", "d_hfw", "Health & Family Welfare", "Unspent balance of ₹12.3 crore not surrendered before financial year close", "Financial Irregularity", "High", "Under Review", 1230.0, "Seven chief medical offices carried forward unspent balances into the new year without revalidation or surrender, contrary to Financial Rules Rule 63.", "Priya Yadav", "17 Nov 2026", "06 Dec 2026 (Overdue)", "Sunita Devi (HFW): Surrender challans compiled for 5 of 7 CMO offices."),
        FindingEntity("f07", "a1", "FA-2026-001", "d_hfw", "Health & Family Welfare", "Payments to medicine suppliers without mandatory quality testing reports", "Compliance", "High", "Open", 320.0, "Payment of ₹3.2 crore was released against supply orders where the drug testing lab report was absent from the payment voucher file.", "Priya Yadav", "29 Nov 2026", "27 Dec 2026", ""),
        FindingEntity("f08", "a2", "PA-2026-002", "d_bed", "Basic Education", "Food grain stock registers not reconciled for two consecutive quarters", "Compliance", "Medium", "Action Planned", 0.0, "District-level stock registers of food grain could not be reconciled with FCI receipts for two quarters, obscuring 4,200 quintals of grain movement.", "Vikram Chauhan", "24 Nov 2026", "19 Dec 2026", "Deepak Kumar (BED): Reconciliation directives issued to 6 BSA offices."),
        FindingEntity("f09", "a2", "PA-2026-002", "d_bed", "Basic Education", "Cook-cum-helper honorarium delayed beyond three months in six districts", "Performance", "Medium", "Open", 0.0, "Honorarium to 8,400 cook-cum-helpers was pending for over three months against the guideline norm of monthly payment.", "Vikram Chauhan", "30 Nov 2026", "03 Jan 2027", ""),
        FindingEntity("f10", "a8", "CA-2026-008", "d_rev", "Revenue", "Mutation requests pending beyond the 90-day limit in four tehsils", "Compliance", "High", "Open", 0.0, "2,318 mutation applications were found pending beyond the 90-day statutory disposal limit under Revenue Code 2006.", "Priya Yadav", "28 Nov 2026", "21 Dec 2026", ""),
        FindingEntity("f12", "a4", "IA-2026-004", "d_pol", "Police", "CCTNS user accounts shared across operators at nine police stations", "IT Security", "Critical", "Open", 0.0, "The same operator credentials were used by multiple persons at nine police stations, defeating individual accountability in the e-FIR workflow.", "Anita Singh", "01 Dec 2026", "23 Dec 2026", ""),
        FindingEntity("f13", "a4", "IA-2026-004", "d_pol", "Police", "Audit trail disabled on the e-FIR module for four months", "IT Security", "High", "Under Review", 0.0, "System configuration shows the audit trail flag was switched off between March and June, coinciding with the disposal of 41 FIRs.", "Anita Singh", "02 Dec 2026", "18 Dec 2026", "Department Coordinator: Audit trail logging re-enabled; root cause note filed."),
        FindingEntity("f14", "a12", "CA-2026-012", "d_irr", "Irrigation & Water Resources", "Running account bills paid without recovery of mobilisation advance", "Financial Irregularity", "High", "Under Review", 310.0, "Recoveries of mobilisation advance were not adjusted in eleven running account bills, leaving ₹3.10 crore outstanding beyond schedule.", "Priya Yadav", "04 Nov 2026", "01 Dec 2026 (Overdue)", "Department Coordinator: Recovery scheduled from next running bill."),
        FindingEntity("f15", "a12", "CA-2026-012", "d_irr", "Irrigation & Water Resources", "Bank guarantees expired before work completion in seven contracts", "Compliance", "Medium", "Action Planned", 0.0, "Performance bank guarantees had lapsed for seven ongoing contracts worth ₹41 crore, exposing the department to unsecured risk.", "Priya Yadav", "11 Nov 2026", "14 Dec 2026", "Department Coordinator: Extension letters requested from contractors."),
        FindingEntity("f21", "a1", "FA-2026-001", "d_hfw", "Health & Family Welfare", "Advance of ₹2.10 crore pending adjustment over 18 months with CMOs", "Financial Irregularity", "Medium", "Open", 210.0, "Advances drawn for medical camps were never adjusted or returned, pending beyond the permitted three months under Financial Rules Rule 237.", "Priya Yadav", "03 Dec 2026", "31 Dec 2026", ""),
        FindingEntity("f22", "a5", "FoA-2026-005", "d_swf", "Social Welfare", "Vendor shell company shares registered address with departmental supplier", "Fraud", "Critical", "Under Review", 0.0, "The printing vendor who supplied institute booklets shares its registered address and director PAN with an empanelled supplier.", "Vikram Chauhan", "23 Nov 2026", "11 Dec 2026", "Department Coordinator: Blacklisting review initiated."),
        FindingEntity("f11", "a8", "CA-2026-008", "d_rev", "Revenue", "Digital signature certificates expired for 23 revenue officers", "IT Security", "Low", "Resolved", 0.0, "Expired DSCs allowed manual insertion of records; all 23 certificates have since been renewed.", "Priya Yadav", "09 Nov 2026", "29 Nov 2026", "Verified renewed by audit team."),
        FindingEntity("f16", "a15", "PA-2026-015", "d_urb", "Urban Development", "Community toilets non-functional for want of water connections", "Performance", "Medium", "Resolved", 0.0, "32 of 80 sampled community toilets lacked water connections; ULB has completed commissioning.", "Vikram Chauhan", "30 Sep 2026", "09 Nov 2026", "Commissioning certificates verified."),
        FindingEntity("f20", "a16", "CA-2026-016", "d_pol", "Police", "Modernisation vehicles procured but GPS units not installed", "Compliance", "Low", "Closed", 0.0, "GPS units supplied for the fleet were lying uninstalled in stores; subsequently installed and verified.", "Anita Singh", "12 Jul 2026", "10 Oct 2026", "Installation verified and closed.")
    )

    fun observations(): List<ObservationEntity> = listOf(
        ObservationEntity("o01", "f01", "a3", "d_pwd", "Public Works Department", "Open tendering for works above ₹10 lakh", "Financial Rules 2017 Rule 149 / Procurement Rules 2020", "Non-Compliant", "Escalated", "04 Dec 2026 (Overdue)", 2, "Head of Department", "No response despite two reminders; escalated for departmental intervention.", 3, ""),
        ObservationEntity("o03", "f04", "a5", "d_swf", "Social Welfare", "DBT uniqueness verification for scholarships", "Scholarship Rules + DBT guidelines", "Non-Compliant", "Escalated", "12 Dec 2026", 1, "Department Director", "Verification pending; escalated to expedite de-duplication data.", 2, ""),
        ObservationEntity("o07", "f15", "a12", "d_irr", "Irrigation & Water Resources", "Validity of performance bank guarantees", "Works Code para 3.42", "Partially Compliant", "Escalated", "06 Dec 2026 (Overdue)", 1, "Department Director", "Automatic escalation: open observation overdue without compliance response.", 2, ""),
        ObservationEntity("o09", "f19", "a7", "d_swf", "Social Welfare", "Aadhaar seeding for DBT beneficiaries", "DBT guidelines 2020", "Partially Compliant", "Escalated", "08 Dec 2026 (Overdue)", 1, "Department Director", "Pending Aadhaar seeding reconciliation needs final sign-off.", 2, ""),
        ObservationEntity("o02", "f06", "a1", "d_hfw", "Health & Family Welfare", "Surrender of unspent balances before FY close", "Financial Rules 2017 Rule 63", "Partially Compliant", "In Progress", "16 Dec 2026", 0, null, "", 1, ""),
        ObservationEntity("o04", "f08", "a2", "d_bed", "Basic Education", "Monthly stock reconciliation of food grain", "MDM Guidelines 2020, para 6.4", "Partially Compliant", "In Progress", "21 Dec 2026", 0, null, "", 1, ""),
        ObservationEntity("o06", "f12", "a4", "d_pol", "Police", "Individual user accounts and access control", "IT Security Guidelines", "Non-Compliant", "Open", "18 Dec 2026", 0, null, "", 1, ""),
        ObservationEntity("o12", "f10", "a8", "d_rev", "Revenue", "Mutation disposal within 90 days", "Revenue Code 2006, Section 33", "Non-Compliant", "In Progress", "15 Dec 2026", 0, null, "", 1, ""),
        ObservationEntity("o14", "f21", "a1", "d_hfw", "Health & Family Welfare", "Adjustment of advances within three months", "Financial Rules 2017 Rule 237", "Non-Compliant", "Open", "20 Dec 2026", 0, null, "", 1, ""),
        ObservationEntity("o15", "f07", "a1", "d_hfw", "Health & Family Welfare", "Quality testing before payment for medicines", "Drugs & Cosmetics Rules 1945", "Non-Compliant", "Open", "24 Dec 2026", 0, null, "", 0, ""),
        ObservationEntity("o10", null, "a1", "d_hfw", "Health & Family Welfare", "Physical verification of stores and equipment", "Financial Rules 2017 Rule 213", "Pending", "Open", "27 Dec 2026", 0, null, "", 0, ""),
        ObservationEntity("o05", null, "a8", "d_rev", "Revenue", "Records retention and digitisation standards", "Records Manual 2021", "Compliant", "Resolved", "24 Nov 2026", 0, null, "", 0, "Compliance certificate verified by audit team."),
        ObservationEntity("o08", null, "a15", "d_urb", "Urban Development", "Geo-tagging of assets created under SBM", "SBM (Urban) Guidelines 2017", "Compliant", "Resolved", "04 Nov 2026", 0, null, "", 0, "Geo-tagged asset register verified."),
        ObservationEntity("o13", "f20", "a16", "d_pol", "Police", "GPS installation in modernisation vehicles", "Modernisation Guidelines", "Compliant", "Resolved", "15 Oct 2026", 0, null, "", 0, "All fleet GPS units installed and verified.")
    )

    fun documents(): List<DocumentEntity> = listOf(
        DocumentEntity(
            id = "doc1",
            name = "National Audit Manual 2024 - Chapter 4 (Working Papers).pdf",
            category = "Guideline",
            fileKind = "pdf",
            departmentId = null,
            departmentName = "All Departments",
            ownerName = "Rajesh Kumar Singh",
            tags = "manual, working papers, standards",
            versionCount = 3,
            sizeBytes = 91_800L,
            uploadedAt = "06 Dec 2026",
            description = "Standard working paper structure, cross-referencing rules, and supervisory review requirements.",
            sharedSummary = "Priya Yadav (View), Vikram Chauhan (View)",
            contentBody = """
                NATIONAL AUDIT MANUAL 2024 — CHAPTER 4: WORKING PAPERS (v3)
                ===========================================================
                Classification: Guideline · Audit & Compliance Wing

                1. PURPOSE & APPLICABILITY
                Working papers provide the primary evidentiary record of audit planning,
                fieldwork testing, departmental replies, and supervisory review. Every
                observation raised in an audit report must trace directly to a verified
                working paper reference (WP-A through WP-F).

                2. MANDATORY WORKING PAPER INDEX
                • WP-A: Audit programme, risk assessment & team allocation
                • WP-B: Opening conference minutes & requisition register
                • WP-C: Sampling methodology & DDO/district sample selection
                • WP-D: Voucher testing sheets & Kosh treasury reconciliations
                • WP-E: Departmental replies, supporting evidence & clarifications
                • WP-F: Summary of findings, closing conference & review sign-off

                3. FIELDWORK DOCUMENTATION RULES
                - Record exact voucher numbers, PFMS reference IDs, and dates.
                - Preserve immutable snapshots of digital evidence with provenance notes.
                - Independent CAO review is mandatory before draft report issuance.

                4. REVISION HISTORY
                v3 (06 Dec 2026) — Added offline mobile fieldwork drafting & sync checklist.
                v2 (24 Nov 2026) — Updated cross-referencing format for multi-para objections.
                v1 (12 Nov 2026) — Initial manual chapter upload.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc2",
            name = "Financial Rules 2017 - Extract of Rules 63, 149, 213 & 237.pdf",
            category = "Policy",
            fileKind = "pdf",
            departmentId = null,
            departmentName = "All Departments",
            ownerName = "Rajesh Kumar Singh",
            tags = "rules, reference, financial",
            versionCount = 2,
            sizeBytes = 89_200L,
            uploadedAt = "05 Dec 2026",
            description = "Quick-reference statutory extract covering unspent balances, procurement, store verification, and advance adjustments.",
            sharedSummary = "Workspace-wide reference",
            contentBody = """
                FINANCIAL RULES 2017 — KEY AUDIT REFERENCE EXTRACT (v2)
                =======================================================
                Issuer: Finance Department · Quick Field Reference

                RULE 63 — SURRENDER OF SAVINGS & UNSPENT BALANCES
                All anticipated savings and unspent grant balances must be surrendered to the
                Finance Department prior to the close of the financial year. Carrying forward
                unspent amounts without formal revalidation is irregular.

                RULE 149 — PROCUREMENT & OPEN TENDERING
                Procurement of goods and works exceeding prescribed monetary ceilings requires
                open competitive e-tendering. Single-bid acceptances require recorded written
                justification approved by the competent financial authority.

                RULE 213 — PHYSICAL VERIFICATION OF STORES
                Physical verification of all consumable and non-consumable stores must be
                conducted at least once every financial year by an officer independent of the
                store custodian, with shortages reported immediately.

                RULE 237 — ADJUSTMENT OF ADVANCES
                Temporary advances drawn for departmental camps or contingencies must be
                adjusted with vouchers or refunded within 3 months of drawal.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc3",
            name = "Annual Audit Plan Framework & Risk Matrix Template.csv",
            category = "Template",
            fileKind = "excel",
            departmentId = null,
            departmentName = "All Departments",
            ownerName = "Rajesh Kumar Singh",
            tags = "planning, risk, matrix",
            versionCount = 4,
            sizeBytes = 10_800L,
            uploadedAt = "04 Dec 2026",
            description = "Structured CSV matrix mapping annual plan coverage, risk weights, and team allocations.",
            sharedSummary = "Rajesh Kumar Singh, Dr. Meena Sharma",
            contentBody = """
                Item,Area,Owner,Status,Notes
                Annual plan coverage,Planning,CAO,Final,17 audits mapped across 12 UP departments
                Risk matrix weights,Risk,Director,Final,Budget 35% / Past Findings 35% / Ageing 30%
                Resource calendar,Teams,CAO,In Review,Officer workload balanced across Q1–Q4
                Department benchmarking,Analytics,Director,Active,Risk scores recalculated for FY 2026-27
                Forensic reserve days,Special Audits,CAO,Approved,150 officer-days reserved for fraud alerts
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc4",
            name = "PFMS Reconciliation Procedure for Field Audits.pdf",
            category = "Guideline",
            fileKind = "pdf",
            departmentId = "d_fin",
            departmentName = "Finance Department",
            ownerName = "Arjun Verma",
            tags = "PFMS, reconciliation, treasury",
            versionCount = 5,
            sizeBytes = 97_000L,
            uploadedAt = "06 Dec 2026",
            description = "Step-by-step SOP for matching DDO expenditure registers against PFMS and Kosh treasury statements.",
            sharedSummary = "Priya Yadav (View)",
            contentBody = """
                PFMS & KOSH TREASURY RECONCILIATION PROCEDURE (v5)
                ==================================================
                Department: Finance Department · Field Audit SOP

                1. EXTRACT PREPARATION
                Obtain monthly DDO expenditure abstracts, PFMS agency payment files, and
                Kosh treasury Form-42 statements for the full financial year under review.

                2. THREE-WAY MATCHING CHECKS
                • Match voucher gross & net totals against PFMS batch settlement IDs.
                • Flag duplicate vendor payments within 7 days of identical amounts.
                • Screen round-sum advances (> ₹10 lakh) and split work orders below
                  tendering thresholds.

                3. EXCEPTION REPORTING
                Record unreconciled variances directly in WP-D and issue formal requisition
                memos to the DDO with a 7-day response window.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc5",
            name = "Health & Family Welfare - FY Utilisation Certificates Bundle.pdf",
            category = "Report",
            fileKind = "pdf",
            departmentId = "d_hfw",
            departmentName = "Health & Family Welfare",
            ownerName = "Sunita Devi",
            tags = "UC, health, CMO",
            versionCount = 1,
            sizeBytes = 86_600L,
            uploadedAt = "03 Dec 2026",
            description = "Submitted utilisation certificates from sampled Chief Medical Officer offices for FY 2025-26.",
            sharedSummary = "Priya Yadav, Vikram Chauhan",
            contentBody = """
                HEALTH & FAMILY WELFARE — UTILISATION CERTIFICATES SUMMARY (v1)
                ===============================================================
                Submitted By: Sunita Devi (Department Coordinator, HFW)

                SAMPLED CMO OFFICES STATUS:
                1. Lucknow CMO — UC submitted & DDO countersigned (₹4.12 Cr)
                2. Kanpur Nagar CMO — UC submitted & DDO countersigned (₹3.85 Cr)
                3. Varanasi CMO — UC submitted, reconciliation complete (₹2.90 Cr)
                4. Sitapur CMO — Treasurer countersignature awaited (₹1.43 Cr)
                5. Agra CMO — Surrender challan for ₹1.80 Cr pending verification

                AUDIT NOTE:
                Linked to Finding f06 (Unspent balance of ₹12.3 crore not surrendered before FY close).
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc6",
            name = "PWD - Tender Files Index (Sampled 45 Works).csv",
            category = "Report",
            fileKind = "excel",
            departmentId = "d_pwd",
            departmentName = "Public Works Department",
            ownerName = "Ravi Prakash",
            tags = "tender, PWD, roads",
            versionCount = 1,
            sizeBytes = 7_200L,
            uploadedAt = "02 Dec 2026",
            description = "Index of 45 sampled road works tender files noting bid counts, award delays, and MB status.",
            sharedSummary = "Priya Yadav (View)",
            contentBody = """
                Work_ID,Division,Contractor,Bids,Award_Days,MB_Verified,Audit_Flag
                PWD-RD-101,Lucknow Div-1,Shree Balaji Constructions,1,98,NO,Critical — No AE sign
                PWD-RD-104,Barabanki Div,Ganga Infra Works,3,54,YES,Compliant
                PWD-RD-112,Unnao Div,Shree Balaji Constructions,1,112,YES,High — Single bid memo missing
                PWD-RD-119,Kanpur Div-2,Jai Bharat Traders,2,147,YES,Medium — Delay > 60 days
                PWD-RD-127,Sitapur Div,Vikas Electricals,1,86,YES,High — Single bid memo missing
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc7",
            name = "Circular: Physical Verification of Stores (FY Cycle).pdf",
            category = "Circular",
            fileKind = "pdf",
            departmentId = null,
            departmentName = "All Departments",
            ownerName = "Dr. Meena Sharma",
            tags = "stores, verification, circular",
            versionCount = 2,
            sizeBytes = 89_200L,
            uploadedAt = "01 Dec 2026",
            description = "Directorate circular instructing annual physical verification of departmental stores.",
            sharedSummary = "All Departments",
            contentBody = """
                CIRCULAR NO. AMS/DIR/2026-14 — PHYSICAL VERIFICATION OF STORES (v2)
                ===================================================================
                Issued By: Dr. Meena Sharma, Audit Director

                All Heads of Departments and Drawing & Disbursing Officers are advised to
                complete annual physical verification of stores, medical inventory, and equipment
                registers under Financial Rules Rule 213 and keep signed certificates ready
                for inspection during FY 2026-27 field audits.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc8",
            name = "IT Audit Security Baseline Checklist.pdf",
            category = "Guideline",
            fileKind = "pdf",
            departmentId = null,
            departmentName = "All Departments",
            ownerName = "Anita Singh",
            tags = "IT audit, security, CCTNS",
            versionCount = 3,
            sizeBytes = 91_800L,
            uploadedAt = "05 Dec 2026",
            description = "Baseline security controls checklist for e-Governance portals (CCTNS, Kosh, e-Hospital).",
            sharedSummary = "Rohit Mishra (View)",
            contentBody = """
                IT AUDIT SECURITY BASELINE CHECKLIST (v3)
                =========================================
                Prepared By: Anita Singh (IT Audit Cell)

                1. IDENTITY & ACCESS MANAGEMENT
                [ ] Unique individual user IDs enforced — zero shared station logins.
                [ ] Multi-factor authentication active for administrative & DDO accounts.
                [ ] Quarterly access review and immediate de-provisioning on transfer.

                2. AUDIT LOGGING & NON-REPUDIATION
                [ ] Immutable audit trail enabled on all transactional modules (e-FIR, Kosh).
                [ ] Minimum 5-year log retention with tamper-evident hashing.

                3. BUSINESS CONTINUITY
                [ ] Bi-annual DR failover drill conducted with documented RPO/RTO metrics.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc9",
            name = "Scholarship DBT - Duplicate Beneficiary Exception Report.pdf",
            category = "Report",
            fileKind = "pdf",
            departmentId = "d_swf",
            departmentName = "Social Welfare",
            ownerName = "Vikram Chauhan",
            tags = "scholarship, DBT, forensic",
            versionCount = 1,
            sizeBytes = 86_600L,
            uploadedAt = "04 Dec 2026",
            description = "Forensic exception report documenting 214 duplicate post-matric scholarship disbursements.",
            sharedSummary = "Rajesh Kumar Singh, Dr. Meena Sharma",
            contentBody = """
                FORENSIC EXCEPTION REPORT — POST-MATRIC SCHOLARSHIP DBT (v1)
                ============================================================
                Audit Ref: FoA-2026-005 · Lead: Vikram Chauhan

                EXECUTIVE SUMMARY
                Data analytics across Q1–Q2 PFMS scholarship batches identified 214 unique
                student identifiers receiving duplicate disbursements totalling ₹42.80 lakh
                via separate institute codes across two districts.

                RECOMMENDED IMMEDIATE ACTIONS
                1. Freeze pending disbursement batches for the 7 flagged institutes.
                2. Initiate physical verification of original admission & attendance registers.
                3. Issue formal recovery orders and refer confirmed fraud cases to Vigilance.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc10",
            name = "e-Hospital HMIS - DR Drill Record 2026.svg",
            category = "Report",
            fileKind = "image",
            departmentId = "d_hfw",
            departmentName = "Health & Family Welfare",
            ownerName = "Sunita Devi",
            tags = "DR, HMIS, availability",
            versionCount = 1,
            sizeBytes = 42_900L,
            uploadedAt = "03 Dec 2026",
            description = "Visual disaster recovery failover record verifying RPO (4 min) and RTO (22 min).",
            sharedSummary = "Anita Singh (View)",
            contentBody = """
                DR DRILL RECORD — e-HOSPITAL HMIS (2026)
                ========================================
                Primary Site Failover : SUCCESS
                RPO Achieved          : 4 minutes (Target ≤ 15 min)
                RTO Achieved          : 22 minutes (Target ≤ 60 min)
                Backup Integrity      : VERIFIED
                Restore Test          : 1,240 patient & billing records OK
                Log Continuity        : CONFIRMED

                Drill conducted jointly by IT Audit Cell and HFW system administrators.
                Sign-off annexures recorded in audit working paper WP-D-04.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc11",
            name = "Audit Observation Escalation Matrix.pdf",
            category = "Policy",
            fileKind = "pdf",
            departmentId = null,
            departmentName = "All Departments",
            ownerName = "Rajesh Kumar Singh",
            tags = "escalation, compliance, SLA",
            versionCount = 2,
            sizeBytes = 89_200L,
            uploadedAt = "02 Dec 2026",
            description = "4-level compliance escalation schedule, reminder timelines, and mandatory remark rules.",
            sharedSummary = "Workspace-wide policy",
            contentBody = """
                AUDIT OBSERVATION ESCALATION MATRIX (v2)
                ========================================
                Level 0 (Day 0–15)  : Observation issued to Department Coordinator + Auto Reminder
                Level 1 (Day 16–30) : Escalated to Department Director (Mandatory remarks required)
                Level 2 (Day 31–60) : Escalated to Head of Department / Secretary
                Level 3 (Day 61–90) : Referred to Departmental Audit Committee
                Level 4 (Day 90+)   : Escalated to Public Accounts / State Oversight Committee

                Note: Offline escalation drafts are queued locally and dispatched once synced.
            """.trimIndent()
        ),
        DocumentEntity(
            id = "doc12",
            name = "Draft Report - Compliance Audit of Irrigation Contractor Payments.doc",
            category = "Report",
            fileKind = "word",
            departmentId = "d_irr",
            departmentName = "Irrigation & Water Resources",
            ownerName = "Priya Yadav",
            tags = "draft report, irrigation, BG",
            versionCount = 1,
            sizeBytes = 7_200L,
            uploadedAt = "06 Dec 2026",
            description = "Draft compliance audit report covering mobilisation advance recoveries and lapsed bank guarantees.",
            sharedSummary = "Rajesh Kumar Singh (View)",
            contentBody = """
                DRAFT COMPLIANCE AUDIT REPORT — IRRIGATION CONTRACTOR PAYMENTS (v1)
                ===================================================================
                Audit Reference: CA-2026-012 · Prepared By: Priya Yadav

                1. SUMMARY OF KEY FINDINGS
                • ₹3.10 crore in mobilisation advances remained unrecovered across 11 running
                  account bills despite exceeding contractual recovery milestones.
                • Performance bank guarantees had expired prior to completion in 7 ongoing
                  canal and drainage contracts valued at ₹41 crore.

                2. AUDIT RECOMMENDATIONS
                Immediate recovery adjustment in upcoming bills and mandatory BG renewal
                verification prior to releasing any further contractor payments.
            """.trimIndent()
        )
    )

    fun ruleReferences(): List<RuleReferenceEntity> = listOf(
        RuleReferenceEntity(
            id = "rule_fin_2",
            number = "G.O. No. 2987/F-9-2024-71(F)-2024",
            title = "Financial Handbook — delegation of financial powers (2024 revision)",
            titleHi = "वित्तीय पुस्तिका — वित्तीय अधिकारों का प्रत्यायोजन (2024 संशोधन)",
            issuer = "Finance Department, Government of Uttar Pradesh",
            kind = "Government Order",
            category = "Delegation",
            effectiveFrom = "2024-10-01",
            effectiveTo = "Current",
            status = "Current",
            version = 2,
            summary = "Revised monetary ceilings for administrative approval, technical sanction and tender acceptance. Applicable to expenditure dated on or after 1 October 2024."
        ),
        RuleReferenceEntity(
            id = "rule_proc_1",
            number = "Tender and Procurement Manual, Chapter 4",
            title = "Works procurement — open tendering thresholds",
            titleHi = "निर्माण क्रय — खुली निविदा की सीमा",
            issuer = "Public Works Department, Government of Uttar Pradesh",
            kind = "Manual",
            category = "Procurement",
            effectiveFrom = "2023-04-01",
            effectiveTo = "Current",
            status = "Current",
            version = 1,
            summary = "Works above the notified value require open e-tendering with pre-qualification; split purchases below thresholds require documented justification and comparative statements."
        ),
        RuleReferenceEntity(
            id = "rule_fin_1",
            number = "G.O. No. 1234/F-9-2021-66(F)-2021",
            title = "Financial Handbook — delegation of financial powers (2021)",
            titleHi = "वित्तीय पुस्तिका — वित्तीय अधिकारों का प्रत्यायोजन",
            issuer = "Finance Department, Government of Uttar Pradesh",
            kind = "Government Order",
            category = "Delegation",
            effectiveFrom = "2021-08-12",
            effectiveTo = "2024-10-01",
            status = "Superseded",
            version = 1,
            summary = "Delegation of drawing and sanction powers for works and procurement. Superseded by G.O. 2987/2024; apply only for transactions prior to 1 October 2024."
        )
    )

    fun reports(): List<ReportEntity> = listOf(
        ReportEntity("r1", "Financial Audit Report - Health & Family Welfare FY 2025-26", "Detailed Audit Report", "a1", "Health & Family Welfare", "Draft", "Priya Yadav", "04 Dec 2026", null, 1, "Draft consolidated report covering expenditure verification, unspent balances and advance adjustments across seven CMO offices."),
        ReportEntity("r5", "Compliance Audit Report - Irrigation Contractor Payments", "Detailed Audit Report", "a12", "Irrigation & Water Resources", "In Review", "Priya Yadav", "06 Dec 2026", null, 1, "Submitted for CAO review. Covers mobilisation advance recoveries and lapsed bank guarantees."),
        ReportEntity("r3", "Performance Audit Report - Swachh Bharat Mission (Urban)", "Detailed Audit Report", "a15", "Urban Development", "Approved", "Vikram Chauhan", "14 Nov 2026", "Rajesh Kumar Singh (CAO)", 2, "Report approved by CAO and awaiting final issue by the Director. Documents community toilets and O&M fund diversion."),
        ReportEntity("r2", "Performance Audit Report - Kanya Sumangala Scheme", "Detailed Audit Report", "a7", "Social Welfare", "Final", "Anita Singh", "30 Oct 2026", "Dr. Meena Sharma (Director)", 3, "Final report issued to department. Coverage of 1.9 lakh beneficiaries verified; installment delays and Aadhaar seeding gaps documented."),
        ReportEntity("r4", "Compliance Audit Report - Police Modernisation Funds", "Detailed Audit Report", "a16", "Police", "Final", "Anita Singh", "10 Sep 2026", "Dr. Meena Sharma (Director)", 2, "Final report issued; all observations closed after GPS installation was verified.")
    )

    fun notices(): List<NoticeEntity> = listOf(
        NoticeEntity("nt1", "DIR/2026/Q3-01", "Q3 Field Audit Closure & Offline Sync Protocol", "All field audit teams travelling to district offices must download required Guidelines & Policies offline before departure and sync fieldwork checklists upon return.", "Operational", "Dr. Meena Sharma", "07 Dec 2026", "All Audit Roles", false),
        NoticeEntity("nt2", "CAO/2026/COMP-19", "Mandatory Action Taken Reports (ATR) for Overdue Paras", "Department Coordinators for PWD, HFW and Irrigation must upload updated ATR responses for all overdue Critical and High findings before 15 Dec 2026.", "Compliance", "Rajesh Kumar Singh", "05 Dec 2026", "Coordinators & Leads", false),
        NoticeEntity("nt3", "FIN/2026/GO-2987", "Updated Financial Delegation Ceilings in Rule Library", "G.O. No. 2987/F-9-2024 has been verified and published in Rules & GOs. Use this version for all transactions dated on or after 1 October 2024.", "Circular", "Arjun Verma", "02 Dec 2026", "All Users", true)
    )

    fun messages(): List<MessageEntity> = listOf(
        MessageEntity("m1", "th1", "HFW audit - utilisation certificates FY 2025-26", "u_senior1", "Priya Yadav", "Sunita Devi (HFW)", "Namaste Sunita ji, the first batch of utilisation certificates is missing the DDO countersignature for 3 districts. Kindly arrange signed copies before Thursday.", "01 Dec · 10:15"),
        MessageEntity("m2", "th1", "HFW audit - utilisation certificates FY 2025-26", "u_coord1", "Sunita Devi", "Priya Yadav", "Priya ji, signed copies for 2 districts are being couriered today. Sitapur copy will reach by Friday — the CMO office was awaiting treasurer signature.", "02 Dec · 11:20"),
        MessageEntity("m3", "th2", "PWD tender audit - weekly status", "u_cao", "Rajesh Kumar Singh", "Priya Yadav", "Priya, what is the position on the single-bidder analysis for the PWD audit? The Director has asked for a position note by Monday.", "04 Dec · 10:15"),
        MessageEntity("m4", "th2", "PWD tender audit - weekly status", "u_senior1", "Priya Yadav", "Rajesh Kumar Singh", "Sir, 12 of 45 sampled works went to single bids. Justification memos are missing in all 12. Draft position note is ready for your review.", "05 Dec · 11:16"),
        MessageEntity("m5", "th3", "Audit plan Q3 - resource allocation", "u_cao", "Rajesh Kumar Singh", "Audit Leads", "Team leads, please review Q3 allocation: Vikram leads forensic scholarship audit, Priya continues PWD, Anita prepares Kosh treasury IT audit.", "06 Dec · 14:30")
    )

    fun activityLogs(): List<ActivityLogEntity> = listOf(
        ActivityLogEntity(userName = "Priya Yadav", action = "Raised finding", entityType = "Finding", entityId = "f01", details = "MB verification finding (Critical) raised on PWD audit CA-2026-003", timestamp = "06 Dec 2026 · 14:20"),
        ActivityLogEntity(userName = "Rajesh Kumar Singh", action = "Escalated observation", entityType = "Observation", entityId = "o01", details = "Rule 149 tendering observation escalated to Level 2 (Head of Department)", timestamp = "05 Dec 2026 · 17:10"),
        ActivityLogEntity(userName = "Vikram Chauhan", action = "Uploaded document", entityType = "Document", entityId = "doc9", details = "Scholarship DBT duplicate beneficiary exception report shared with CAO", timestamp = "04 Dec 2026 · 16:05"),
        ActivityLogEntity(userName = "Sunita Devi", action = "Responded to finding", entityType = "Finding", entityId = "f06", details = "Submitted CMO unspent balance surrender status for HFW", timestamp = "04 Dec 2026 · 11:45"),
        ActivityLogEntity(userName = "Amit Kumar", action = "Updated checklist", entityType = "Audit", entityId = "a1", details = "Voucher testing marked completed with Kosh treasury verification notes", timestamp = "03 Dec 2026 · 15:30"),
        ActivityLogEntity(userName = "Dr. Meena Sharma", action = "Approved report", entityType = "Report", entityId = "r2", details = "Kanya Sumangala performance audit report finalised & issued", timestamp = "02 Dec 2026 · 12:00")
    )

    fun teams(): List<TeamEntity> = listOf(
        TeamEntity(
            id = "tm_fin",
            name = "Financial Audit Team A",
            leadName = "Priya Yadav",
            membersSummary = "Priya Yadav (Lead), Amit Kumar, Neha Gupta",
            memberCount = 3,
            specialisation = "Financial & Treasury Audits",
            status = "Active",
            description = "Handles DDO expenditure vouching, Kosh treasury reconciliations, and utilisation certificate audits."
        ),
        TeamEntity(
            id = "tm_perf",
            name = "Performance & Schemes Team B",
            leadName = "Vikram Chauhan",
            membersSummary = "Vikram Chauhan (Lead), Neha Gupta, Rohit Mishra",
            memberCount = 3,
            specialisation = "Scheme Outcomes & Performance",
            status = "Active",
            description = "Evaluates flagship welfare and education schemes including Mid-Day Meal, Kanya Sumangala and SBM."
        ),
        TeamEntity(
            id = "tm_comp",
            name = "Works & Procurement Team C",
            leadName = "Priya Yadav",
            membersSummary = "Priya Yadav (Lead), Amit Kumar, Kavita Singh, Anita Singh",
            memberCount = 4,
            specialisation = "Works, Tendering & Compliance",
            status = "Active",
            description = "Specialises in PWD road works, irrigation mobilisation advances, MB verification and Procurement Rules."
        ),
        TeamEntity(
            id = "tm_it",
            name = "IT & Digital Systems Team D",
            leadName = "Anita Singh",
            membersSummary = "Anita Singh (Lead), Rohit Mishra, Amit Kumar",
            memberCount = 3,
            specialisation = "IT Controls & Cyber Security",
            status = "Active",
            description = "Conducts access control, audit trail, DSC integrity and DR drills across CCTNS and Kosh Treasury."
        ),
        TeamEntity(
            id = "tm_for",
            name = "Forensic & Special Investigations Cell",
            leadName = "Vikram Chauhan",
            membersSummary = "Vikram Chauhan (Lead), Amit Kumar, Kavita Singh",
            memberCount = 3,
            specialisation = "Forensic & DBT Fraud Analytics",
            status = "Active",
            description = "Rapid-response forensic wing investigating duplicate DBT trails, shell vendors and payment anomalies."
        )
    )

    fun flaggedTransactions(): List<FlaggedTransactionEntity> = listOf(
        FlaggedTransactionEntity(
            id = "tx_01",
            refNo = "PFMS-2026-88412",
            departmentId = "d_pwd",
            departmentName = "Public Works Department",
            vendor = "Shree Balaji Constructions",
            description = "Duplicate running account bill for Sitapur–Hardoi SH-21 resurfacing",
            amountLakh = 86.50,
            mode = "PFMS",
            date = "24 Nov 2026",
            riskScore = 94,
            anomalyReason = "Identical voucher amount released twice within 5 days without AE MB countersignature",
            reviewStatus = "Pending review"
        ),
        FlaggedTransactionEntity(
            id = "tx_02",
            refNo = "RTGS-2026-44109",
            departmentId = "d_swf",
            departmentName = "Social Welfare",
            vendor = "Saraswati Printing Press",
            description = "Four split work orders for institute scholarship booklets",
            amountLakh = 38.40,
            mode = "RTGS",
            date = "21 Nov 2026",
            riskScore = 91,
            anomalyReason = "4 invoices of ₹9.60L issued on consecutive days just below ₹10L e-tender threshold; shared vendor address",
            reviewStatus = "Pending review"
        ),
        FlaggedTransactionEntity(
            id = "tx_03",
            refNo = "PFMS-2026-79230",
            departmentId = "d_irr",
            departmentName = "Irrigation & Water Resources",
            vendor = "Ganga Infra Works Pvt Ltd",
            description = "Mobilisation advance release on Sharda Canal lining package",
            amountLakh = 250.00,
            mode = "PFMS",
            date = "19 Nov 2026",
            riskScore = 88,
            anomalyReason = "Round-sum ₹2.50 Cr advance paid while performance bank guarantee had expired 14 days prior",
            reviewStatus = "Pending review"
        ),
        FlaggedTransactionEntity(
            id = "tx_04",
            refNo = "RTGS-2026-51022",
            departmentId = "d_hfw",
            departmentName = "Health & Family Welfare",
            vendor = "UP Medical Supplies Corp",
            description = "Emergency procurement batch of IV fluids and diagnostics",
            amountLakh = 145.00,
            mode = "RTGS",
            date = "15 Nov 2026",
            riskScore = 85,
            anomalyReason = "Sunday batch disbursement processed without mandatory drug quality lab certificate attached",
            reviewStatus = "Pending review"
        ),
        FlaggedTransactionEntity(
            id = "tx_05",
            refNo = "PFMS-2026-66204",
            departmentId = "d_bed",
            departmentName = "Basic Education",
            vendor = "Om Sai Computers & Peripherals",
            description = "Cluster purchase of smart-class projectors across 3 blocks",
            amountLakh = 29.85,
            mode = "PFMS",
            date = "12 Nov 2026",
            riskScore = 76,
            anomalyReason = "Three separate block invoices billed to same GSTIN within 48 hours at 18% above GeM benchmark",
            reviewStatus = "Pending review"
        ),
        FlaggedTransactionEntity(
            id = "tx_06",
            refNo = "NEFT-2026-30918",
            departmentId = "d_rdd",
            departmentName = "Rural Development",
            vendor = "Kisan Agro Material Suppliers",
            description = "MGNREGA material component payout for interlocking tiles",
            amountLakh = 64.20,
            mode = "NEFT",
            date = "09 Nov 2026",
            riskScore = 72,
            anomalyReason = "Wage-to-material ratio exceeded 60:40 statutory ceiling in 2 blocks for Q2",
            reviewStatus = "Pending review"
        ),
        FlaggedTransactionEntity(
            id = "tx_07",
            refNo = "PFMS-2026-59011",
            departmentId = "d_hfw",
            departmentName = "Health & Family Welfare",
            vendor = "Apex Diagnostics & Labs",
            description = "District pathology reagent annual rate contract settlement",
            amountLakh = 48.00,
            mode = "PFMS",
            date = "04 Nov 2026",
            riskScore = 61,
            anomalyReason = "High round-figure payment flagged by automated outlier model",
            reviewStatus = "Rejected - false positive",
            reviewedBy = "Priya Yadav",
            reviewNote = "Verified against approved annual rate contract and CMO receipt vouchers; genuine quarterly settlement."
        ),
        FlaggedTransactionEntity(
            id = "tx_08",
            refNo = "PFMS-2026-41205",
            departmentId = "d_swf",
            departmentName = "Social Welfare",
            vendor = "DBT Batch #SWF-209 (214 Accounts)",
            description = "Post-Matric scholarship batch disbursement — Lucknow & Sitapur",
            amountLakh = 42.80,
            mode = "PFMS",
            date = "01 Nov 2026",
            riskScore = 96,
            anomalyReason = "214 student Aadhaar-seeded IDs matched prior settled disbursement in same academic quarter",
            reviewStatus = "Accepted",
            reviewedBy = "Vikram Chauhan",
            reviewNote = "Confirmed duplicate disbursement; formally linked to forensic Finding f04."
        )
    )

    fun committees(): List<CommitteeEntity> = listOf(
        CommitteeEntity(
            id = "com_pwd_ord",
            name = "PWD Departmental Audit Committee",
            kind = "Ordinary",
            departmentName = "Public Works Department",
            orderRef = "G.O. 1142/PWD-Audit/2025",
            cadence = "Quarterly",
            quorum = 4,
            chairName = "Anil Kumar Yadav (E-in-C)",
            secretaryName = "Ravi Prakash (Coordinator)",
            memberCount = 6,
            nextMeetingDate = "18 Dec 2026 · 11:00 AM",
            nextMeetingVenue = "Nirman Bhawan Conf. Hall, Lucknow",
            meetingPhase = "Agenda Circulated",
            policyReady = true,
            latestMinutes = "Agenda circulated for 14 pending PWD paras including MB verification finding f01 and single-bidder tenders (f02)."
        ),
        CommitteeEntity(
            id = "com_sic_state",
            name = "Serious Irregularities Committee (SIC)",
            kind = "Serious Irregularities",
            departmentName = "Social Welfare & Irrigation",
            orderRef = "G.O. 884/FIN-SIC/2026",
            cadence = "Monthly",
            quorum = 5,
            chairName = "Dr. Meena Sharma (Audit Director)",
            secretaryName = "Rajesh Kumar Singh (CAO)",
            memberCount = 7,
            nextMeetingDate = "22 Dec 2026 · 03:00 PM",
            nextMeetingVenue = "Directorate Auditorium, Yojana Bhawan",
            meetingPhase = "Scheduled",
            policyReady = true,
            latestMinutes = "Prior session directed recovery proceedings on 214 duplicate scholarship cases (f04) and lapsed bank guarantees (f15)."
        ),
        CommitteeEntity(
            id = "com_state_over",
            name = "State Audit Oversight Committee",
            kind = "State Oversight",
            departmentName = "All 12 Departments",
            orderRef = "G.O. 310/CS-Audit/2024",
            cadence = "Bi-Annual",
            quorum = 6,
            chairName = "Principal Secretary (Finance)",
            secretaryName = "Dr. Meena Sharma (Audit Director)",
            memberCount = 9,
            nextMeetingDate = "14 Jan 2027 · 10:30 AM",
            nextMeetingVenue = "Lok Bhawan Committee Room 2",
            meetingPhase = "Minutes Confirmed",
            policyReady = true,
            latestMinutes = "Confirmed FY 2026-27 annual audit coverage targets, mandatory offline fieldwork SOP, and Level-4 escalation norms."
        )
    )

    fun periodicReturns(): List<PeriodicReturnEntity> = listOf(
        PeriodicReturnEntity(
            id = "ret_hfw_q3",
            periodLabel = "Q3 · Oct–Dec 2026",
            fiscalYear = "2026-27",
            departmentId = "d_hfw",
            departmentName = "Health & Family Welfare",
            status = "Submitted",
            ownerName = "Sunita Devi",
            dueDate = "15 Dec 2026",
            issuedParas = 28,
            disposedParas = 16,
            outstandingParas = 12,
            recoveryBalanceLakh = 1440.0,
            narrative = "5 of 7 CMO offices have compiled surrender challans for unspent balances; drug testing lab certificates awaited from 2 districts."
        ),
        PeriodicReturnEntity(
            id = "ret_pwd_q3",
            periodLabel = "Q3 · Oct–Dec 2026",
            fiscalYear = "2026-27",
            departmentId = "d_pwd",
            departmentName = "Public Works Department",
            status = "Returned",
            ownerName = "Ravi Prakash",
            dueDate = "12 Dec 2026",
            issuedParas = 34,
            disposedParas = 15,
            outstandingParas = 19,
            recoveryBalanceLakh = 118.5,
            narrative = "Returned by CAO: measurement book inquiry status and division-wise tender delay justification annexures missing."
        ),
        PeriodicReturnEntity(
            id = "ret_bed_q3",
            periodLabel = "Q3 · Oct–Dec 2026",
            fiscalYear = "2026-27",
            departmentId = "d_bed",
            departmentName = "Basic Education",
            status = "Draft",
            ownerName = "Deepak Kumar",
            dueDate = "20 Dec 2026",
            issuedParas = 22,
            disposedParas = 14,
            outstandingParas = 8,
            recoveryBalanceLakh = 46.2,
            narrative = "Draft prepared after reconciling FCI food grain stocks across 4 of 6 sampled districts."
        ),
        PeriodicReturnEntity(
            id = "ret_swf_q2",
            periodLabel = "Q2 · Jul–Sep 2026",
            fiscalYear = "2026-27",
            departmentId = "d_swf",
            departmentName = "Social Welfare",
            status = "Accepted",
            ownerName = "Kavita Ram",
            dueDate = "15 Oct 2026",
            issuedParas = 19,
            disposedParas = 15,
            outstandingParas = 4,
            recoveryBalanceLakh = 42.8,
            narrative = "Accepted by Audit Directorate; remaining 4 paras linked to ongoing Post-Matric Scholarship forensic audit."
        )
    )

    fun notifications(): List<NotificationEntity> = listOf(
        NotificationEntity(
            id = "nf_1",
            type = "Escalation",
            title = "Level 2 Escalation — PWD Rule 149 Tendering",
            body = "Observation o01 escalated to Head of Department after 2 reminders went unanswered.",
            timestamp = "Today · 09:40",
            isRead = false,
            targetModule = "compliance",
            targetId = "o01"
        ),
        NotificationEntity(
            id = "nf_2",
            type = "Finding",
            title = "Critical Fraud Alert · 214 Duplicate DBT Payouts",
            body = "Forensic Finding f04 (₹42.80L) in Social Welfare requires CAO review.",
            timestamp = "Today · 08:15",
            isRead = false,
            targetModule = "findings",
            targetId = "f04"
        ),
        NotificationEntity(
            id = "nf_3",
            type = "Review",
            title = "6 PFMS Payment Anomalies Awaiting Review",
            body = "Analytics detected ₹6.14 Cr in flagged transactions including split invoices & duplicate road bills.",
            timestamp = "Yesterday · 17:30",
            isRead = false,
            targetModule = "analytics",
            targetId = "tx_01"
        ),
        NotificationEntity(
            id = "nf_4",
            type = "Deadline",
            title = "Q3 Periodic Return Returned for Revision",
            body = "PWD Q3 return was returned by CAO for missing MB inquiry annexures (due 12 Dec).",
            timestamp = "Yesterday · 14:10",
            isRead = false,
            targetModule = "returns",
            targetId = "ret_pwd_q3"
        ),
        NotificationEntity(
            id = "nf_5",
            type = "Report",
            title = "Irrigation Compliance Report Ready for CAO Review",
            body = "CA-2026-012 report submitted by Priya Yadav (96% fieldwork complete).",
            timestamp = "06 Dec · 16:45",
            isRead = true,
            targetModule = "reports",
            targetId = "r5"
        ),
        NotificationEntity(
            id = "nf_6",
            type = "Compliance",
            title = "PWD Audit Committee Agenda Circulated",
            body = "Meeting scheduled for 18 Dec 2026 at Nirman Bhawan Conf. Hall.",
            timestamp = "05 Dec · 11:20",
            isRead = true,
            targetModule = "committees",
            targetId = "com_pwd_ord"
        ),
        NotificationEntity(
            id = "nf_7",
            type = "System",
            title = "Offline Fieldwork Pack Ready to Download",
            body = "Enable offline documents in Settings to cache all 12 guidelines, circulars & reports locally.",
            timestamp = "04 Dec · 09:00",
            isRead = true,
            targetModule = "settings",
            targetId = null
        )
    )

    fun loginEvents(): List<LoginEventEntity> = listOf(
        LoginEventEntity("lg_01", "Arjun Verma", "System Administrator", "Pixel 8 Pro", "Android 15", "10.14.22.104", "Password + Device Pin", "Success", "08 Dec 2026 · 09:12"),
        LoginEventEntity("lg_02", "Dr. Meena Sharma", "Audit Director", "Galaxy Tab S9", "Android 14", "10.14.18.41", "Directorate SSO", "Success", "08 Dec 2026 · 08:55"),
        LoginEventEntity("lg_03", "Rajesh Kumar Singh", "Chief Audit Officer", "OnePlus 12", "Android 15", "10.14.22.88", "Password + OTP", "Success", "07 Dec 2026 · 18:04"),
        LoginEventEntity("lg_04", "Priya Yadav", "Senior Audit Officer", "Pixel 7a (Field)", "Android 14", "172.20.4.19", "Offline Session Resume", "Success", "07 Dec 2026 · 14:32"),
        LoginEventEntity("lg_05", "Vikram Chauhan", "Senior Audit Officer", "Samsung A55", "Android 14", "172.20.9.72", "Password", "Success", "07 Dec 2026 · 11:18"),
        LoginEventEntity("lg_06", "Unknown Attempt", "Coordinator (PWD)", "Web Client", "Windows 11", "103.82.14.201", "Password", "Failed", "06 Dec 2026 · 22:41"),
        LoginEventEntity("lg_07", "Sunita Devi", "Department Coordinator", "Redmi Note 13", "Android 14", "10.18.6.53", "Password", "Success", "06 Dec 2026 · 16:05"),
        LoginEventEntity("lg_08", "Amit Kumar", "Junior Audit Officer", "Moto Edge 50", "Android 14", "172.20.4.25", "Offline Session Resume", "Success", "06 Dec 2026 · 09:50")
    )

    fun rolePermissions(): List<RolePermissionEntity> = listOf(
        RolePermissionEntity(
            roleKey = "admin",
            roleLabel = "System Administrator",
            description = "Full workspace governance, user & permission management, backup and audit trail access.",
            actionsCsv = "audit.create,audit.execute,audit.approve,finding.create,finding.respond,observation.escalate,report.approve,team.manage,committee.manage,return.approve,analytics.review,settings.admin"
        ),
        RolePermissionEntity(
            roleKey = "director",
            roleLabel = "Audit Director",
            description = "Strategic approval of annual plans, final audit reports, SIC committees and state oversight.",
            actionsCsv = "audit.create,audit.approve,observation.escalate,report.approve,committee.manage,return.approve,analytics.review"
        ),
        RolePermissionEntity(
            roleKey = "cao",
            roleLabel = "Chief Audit Officer",
            description = "Operational lead overseeing team allocation, fieldwork review, escalations and periodic returns.",
            actionsCsv = "audit.create,audit.execute,audit.approve,finding.create,finding.respond,observation.escalate,report.approve,team.manage,committee.manage,return.approve,analytics.review"
        ),
        RolePermissionEntity(
            roleKey = "senior",
            roleLabel = "Senior Audit Officer",
            description = "Leads field audits, raises findings, reviews junior workpapers and flags PFMS anomalies.",
            actionsCsv = "audit.execute,finding.create,finding.respond,observation.escalate,analytics.review"
        ),
        RolePermissionEntity(
            roleKey = "junior",
            roleLabel = "Junior Audit Officer",
            description = "Executes fieldwork checklists, logs evidence/workpapers and drafts initial observations.",
            actionsCsv = "audit.execute,finding.create"
        ),
        RolePermissionEntity(
            roleKey = "coordinator",
            roleLabel = "Department Coordinator",
            description = "Submits departmental ATR responses, uploads utilisation documents and files periodic returns.",
            actionsCsv = "finding.respond"
        )
    )
}
