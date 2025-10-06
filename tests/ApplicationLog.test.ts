import { describe, it, expect, beforeEach } from "vitest";
import { stringUtf8CV, uintCV, buffCV, boolCV, principalCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_FARMER = 101;
const ERR_INVALID_FIELD = 102;
const ERR_INVALID_PESTICIDE = 103;
const ERR_INVALID_QUANTITY = 104;
const ERR_INVALID_DOSE = 117;
const ERR_INVALID_DATE = 105;
const ERR_INVALID_HASH = 106;
const ERR_MAX_LOGS_EXCEEDED = 114;
const ERR_LOG_NOT_FOUND = 108;
const ERR_INVALID_LOCATION = 111;
const ERR_INVALID_WEATHER = 112;
const ERR_INVALID_METHOD = 118;
const ERR_INVALID_REENTRY_INTERVAL = 120;
const ERR_INVALID_CURRENCY = 116;

interface Log {
  farmer: string;
  fieldId: number;
  pesticideId: number;
  quantity: number;
  dose: number;
  applicationDate: number;
  dataHash: Uint8Array;
  timestamp: number;
  location: string;
  weather: string;
  applicator: string;
  method: string;
  protectiveGear: boolean;
  reentryInterval: number;
  status: boolean;
  currency: string;
}

interface LogUpdate {
  updateQuantity: number;
  updateDose: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class ApplicationLogMock {
  state: {
    nextLogId: number;
    maxLogs: number;
    loggingFee: number;
    complianceContract: string | null;
    farmRegistryContract: string | null;
    pesticideRegistryContract: string | null;
    logs: Map<number, Log>;
    logsByFarmer: Map<string, number[]>;
    logsByField: Map<number, number[]>;
    logUpdates: Map<number, LogUpdate>;
  } = {
    nextLogId: 0,
    maxLogs: 100000,
    loggingFee: 100,
    complianceContract: null,
    farmRegistryContract: null,
    pesticideRegistryContract: null,
    logs: new Map(),
    logsByFarmer: new Map(),
    logsByField: new Map(),
    logUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextLogId: 0,
      maxLogs: 100000,
      loggingFee: 100,
      complianceContract: null,
      farmRegistryContract: null,
      pesticideRegistryContract: null,
      logs: new Map(),
      logsByFarmer: new Map(),
      logsByField: new Map(),
      logUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  setComplianceContract(contract: string): Result<boolean> {
    this.state.complianceContract = contract;
    return { ok: true, value: true };
  }

  setLoggingFee(newFee: number): Result<boolean> {
    if (!this.state.complianceContract) return { ok: false, value: false };
    this.state.loggingFee = newFee;
    return { ok: true, value: true };
  }

  logApplication(
    fieldId: number,
    pesticideId: number,
    quantity: number,
    dose: number,
    applicationDate: number,
    dataHash: Uint8Array,
    location: string,
    weather: string,
    applicator: string,
    method: string,
    protectiveGear: boolean,
    reentryInterval: number,
    currency: string
  ): Result<number> {
    if (this.state.nextLogId >= this.state.maxLogs) return { ok: false, value: ERR_MAX_LOGS_EXCEEDED };
    if (fieldId <= 0) return { ok: false, value: ERR_INVALID_FIELD };
    if (pesticideId <= 0) return { ok: false, value: ERR_INVALID_PESTICIDE };
    if (quantity <= 0) return { ok: false, value: ERR_INVALID_QUANTITY };
    if (dose <= 0) return { ok: false, value: ERR_INVALID_DOSE };
    if (applicationDate < this.blockHeight) return { ok: false, value: ERR_INVALID_DATE };
    if (dataHash.length !== 32) return { ok: false, value: ERR_INVALID_HASH };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (weather.length > 50) return { ok: false, value: ERR_INVALID_WEATHER };
    if (method.length > 50) return { ok: false, value: ERR_INVALID_METHOD };
    if (reentryInterval <= 0) return { ok: false, value: ERR_INVALID_REENTRY_INTERVAL };
    if (!["STX", "USD"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (!this.state.complianceContract) return { ok: false, value: ERR_NOT_AUTHORIZED };

    this.stxTransfers.push({ amount: this.state.loggingFee, from: this.caller, to: this.state.complianceContract });

    const id = this.state.nextLogId;
    const log: Log = {
      farmer: this.caller,
      fieldId,
      pesticideId,
      quantity,
      dose,
      applicationDate,
      dataHash,
      timestamp: this.blockHeight,
      location,
      weather,
      applicator,
      method,
      protectiveGear,
      reentryInterval,
      status: true,
      currency,
    };
    this.state.logs.set(id, log);
    const farmerLogs = this.state.logsByFarmer.get(this.caller) || [];
    farmerLogs.push(id);
    this.state.logsByFarmer.set(this.caller, farmerLogs);
    const fieldLogs = this.state.logsByField.get(fieldId) || [];
    fieldLogs.push(id);
    this.state.logsByField.set(fieldId, fieldLogs);
    this.state.nextLogId++;
    return { ok: true, value: id };
  }

  getLog(id: number): Log | null {
    return this.state.logs.get(id) || null;
  }

  updateLog(id: number, newQuantity: number, newDose: number): Result<boolean> {
    const log = this.state.logs.get(id);
    if (!log) return { ok: false, value: false };
    if (log.farmer !== this.caller) return { ok: false, value: false };
    if (newQuantity <= 0) return { ok: false, value: false };
    if (newDose <= 0) return { ok: false, value: false };

    const updated: Log = {
      ...log,
      quantity: newQuantity,
      dose: newDose,
      timestamp: this.blockHeight,
    };
    this.state.logs.set(id, updated);
    this.state.logUpdates.set(id, {
      updateQuantity: newQuantity,
      updateDose: newDose,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getLogCount(): Result<number> {
    return { ok: true, value: this.state.nextLogId };
  }
}

describe("ApplicationLog", () => {
  let contract: ApplicationLogMock;

  beforeEach(() => {
    contract = new ApplicationLogMock();
    contract.reset();
  });

  it("logs an application successfully", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(32).fill(0);
    const result = contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const log = contract.getLog(0);
    expect(log?.fieldId).toBe(1);
    expect(log?.pesticideId).toBe(2);
    expect(log?.quantity).toBe(100);
    expect(log?.dose).toBe(50);
    expect(log?.location).toBe("FarmLocation");
    expect(log?.currency).toBe("STX");
    expect(contract.stxTransfers).toEqual([{ amount: 100, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects invalid field id", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(32).fill(0);
    const result = contract.logApplication(
      0,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_FIELD);
  });

  it("rejects invalid quantity", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(32).fill(0);
    const result = contract.logApplication(
      1,
      2,
      0,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_QUANTITY);
  });

  it("rejects without compliance contract", () => {
    const dataHash = new Uint8Array(32).fill(0);
    const result = contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects invalid currency", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(32).fill(0);
    const result = contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "BTC"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_CURRENCY);
  });

  it("updates a log successfully", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(32).fill(0);
    contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    const result = contract.updateLog(0, 200, 100);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const log = contract.getLog(0);
    expect(log?.quantity).toBe(200);
    expect(log?.dose).toBe(100);
    const update = contract.state.logUpdates.get(0);
    expect(update?.updateQuantity).toBe(200);
    expect(update?.updateDose).toBe(100);
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for non-existent log", () => {
    contract.setComplianceContract("ST2TEST");
    const result = contract.updateLog(99, 200, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-farmer", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(32).fill(0);
    contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    contract.caller = "ST3FAKE";
    const result = contract.updateLog(0, 200, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets logging fee successfully", () => {
    contract.setComplianceContract("ST2TEST");
    const result = contract.setLoggingFee(200);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.loggingFee).toBe(200);
    const dataHash = new Uint8Array(32).fill(0);
    contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    expect(contract.stxTransfers).toEqual([{ amount: 200, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects logging fee change without compliance contract", () => {
    const result = contract.setLoggingFee(200);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct log count", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(32).fill(0);
    contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    contract.logApplication(
      3,
      4,
      200,
      100,
      2000,
      dataHash,
      "AnotherLocation",
      "Rainy",
      "ST4APPL",
      "Drip",
      false,
      48,
      "USD"
    );
    const result = contract.getLogCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("rejects log with max logs exceeded", () => {
    contract.setComplianceContract("ST2TEST");
    contract.state.maxLogs = 1;
    const dataHash = new Uint8Array(32).fill(0);
    contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    const result = contract.logApplication(
      3,
      4,
      200,
      100,
      2000,
      dataHash,
      "AnotherLocation",
      "Rainy",
      "ST4APPL",
      "Drip",
      false,
      48,
      "USD"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_LOGS_EXCEEDED);
  });

  it("rejects invalid data hash length", () => {
    contract.setComplianceContract("ST2TEST");
    const dataHash = new Uint8Array(31).fill(0);
    const result = contract.logApplication(
      1,
      2,
      100,
      50,
      1000,
      dataHash,
      "FarmLocation",
      "Sunny",
      "ST3APPL",
      "Spray",
      true,
      24,
      "STX"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_HASH);
  });
});