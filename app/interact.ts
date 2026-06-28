import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Connection, Keypair } from "@solana/web3.js";
import * as fs from "fs";
import * as path from "path";

// Load IDL
const idlPath = path.join(__dirname, "..", "target", "idl", "counter.json");
const idl = JSON.parse(fs.readFileSync(idlPath, "utf-8"));

// Load wallet keypair
const walletPath = path.join(
  process.env.HOME!,
  ".config",
  "solana",
  "id.json"
);
const secretKey = Uint8Array.from(
  JSON.parse(fs.readFileSync(walletPath, "utf-8"))
);
const keypair = Keypair.fromSecretKey(secretKey);

// Setup connection and provider
const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const wallet = new anchor.Wallet(keypair);
const provider = new anchor.AnchorProvider(connection, wallet, {
  commitment: "confirmed",
});
anchor.setProvider(provider);

const programId = new PublicKey(idl.address);
const program = new Program(idl, provider);

// Derive PDA for the counter account
const [counterPDA] = PublicKey.findProgramAddressSync(
  [Buffer.from("counter")],
  programId
);

async function main() {
  console.log("Program ID:", programId.toBase58());
  console.log("Wallet:", keypair.publicKey.toBase58());
  console.log("Counter PDA:", counterPDA.toBase58());
  console.log("---");

  // 1. Initialize
  console.log("Calling initialize...");
  const initTx = await program.methods
    .initialize()
    .accounts({
      payer: keypair.publicKey,
    })
    .rpc();
  console.log("Initialize TX:", initTx);
  console.log(
    `Explorer: https://explorer.solana.com/tx/${initTx}?cluster=devnet`
  );

  // Read counter state after initialize
  const counterAfterInit = await (program.account as any).counter.fetch(counterPDA);
  console.log("Counter after initialize:", counterAfterInit.count.toString());
  console.log("Authority:", counterAfterInit.authority.toBase58());
  console.log("---");

  // 2. Increment
  console.log("Calling increment...");
  const incrTx = await program.methods
    .increment()
    .accounts({
      authority: keypair.publicKey,
    })
    .rpc();
  console.log("Increment TX:", incrTx);
  console.log(
    `Explorer: https://explorer.solana.com/tx/${incrTx}?cluster=devnet`
  );

  // Read counter state after increment
  const counterAfterIncr = await (program.account as any).counter.fetch(counterPDA);
  console.log("Counter after increment:", counterAfterIncr.count.toString());
  console.log("---");
  console.log("Done!");
}

main().catch(console.error);
