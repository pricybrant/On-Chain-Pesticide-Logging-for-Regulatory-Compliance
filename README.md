# 🌿 On-Chain Pesticide Logging for Regulatory Compliance

Welcome to a revolutionary way to track and verify pesticide usage in agriculture using the Stacks blockchain! This project ensures transparent, immutable logging of pesticide applications to help farmers comply with regulations, prevent overuse, and enable easy audits by authorities.

## ✨ Features

📝 Log pesticide applications with details like type, quantity, location, and timestamp  
🔒 Immutable on-chain records to prevent tampering  
✅ Automated compliance checks against regulatory limits  
👥 Role-based access for farmers, suppliers, regulators, and auditors  
📊 Generate verifiable reports for inspections or certifications  
🚫 Detect and flag violations in real-time  
🌐 Integration with IoT devices for automated logging (via off-chain oracles)  
🔍 Query historical data for traceability from farm to table  

## 🛠 How It Works

This project leverages Clarity smart contracts on the Stacks blockchain to create a decentralized system for pesticide management. It involves 8 interconnected smart contracts to handle registration, logging, verification, and compliance.

### Key Smart Contracts
1. **UserRegistry.clar**: Manages user roles (farmers, regulators, suppliers) and authentication.  
2. **PesticideRegistry.clar**: Registers approved pesticides with details like chemical composition, safe usage limits, and expiration dates.  
3. **FarmRegistry.clar**: Records farm details, including fields, GPS coordinates, and ownership.  
4. **ApplicationLog.clar**: Core contract for logging pesticide applications, storing hashes of application data (e.g., date, quantity, pesticide ID, field ID).  
5. **ComplianceChecker.clar**: Validates logs against rules (e.g., max quantity per acre, restricted periods) using data from PesticideRegistry and FarmRegistry.  
6. **VerificationContract.clar**: Allows querying and verifying ownership/authenticity of logs via hashes and timestamps.  
7. **ReportingContract.clar**: Aggregates data to generate compliance reports, exportable for off-chain use.  
8. **AuditTrail.clar**: Logs all interactions for auditing, enabling regulators to trace changes or accesses.

**For Farmers**  
- Register your farm and user profile via UserRegistry and FarmRegistry.  
- Select a pesticide from PesticideRegistry.  
- Call log-application in ApplicationLog with details (e.g., pesticide ID, quantity, field ID).  
- The ComplianceChecker automatically validates the entry. If compliant, it's timestamped immutably.  

**For Regulators/Auditors**  
- Use VerificationContract to confirm log authenticity.  
- Query ReportingContract for farm-specific or regional reports.  
- AuditTrail provides a full history to detect any anomalies.  

**For Suppliers**  
- Register new pesticides in PesticideRegistry with regulatory approvals.  
- View aggregated (anonymized) usage data for supply chain insights.  

This setup solves real-world issues like falsified records, environmental overexposure, and slow audits by providing a tamper-proof, transparent ledger. Deploy on Stacks for low-cost, Bitcoin-secured transactions!