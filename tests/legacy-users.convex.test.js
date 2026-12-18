import { expect, test } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);

test("legacy user without email keeps identity, existing progress and account ownership on sign-in", async () => {
    const t = setup();
    const legacyId = await t.run(ctx => ctx.db.insert("users", {
        clerkId: "legacy-a", name: "Existing Kindred", createdAt: 1,
        adultConfirmed: true, onboardingComplete: true, companion: {name:"Kindred"},
    }));
    const otherId = await t.run(ctx => ctx.db.insert("users", {
        clerkId: "legacy-b", createdAt: 2,
    }));
    const a = t.withIdentity({subject:"legacy-a",email:"legacy-a@example.invalid"});
    const b = t.withIdentity({subject:"legacy-b"});
    expect(await a.mutation(api.users.storeUser)).toBe(legacyId);
    expect(await a.query(api.users.getUser)).toMatchObject({
        _id: legacyId, clerkId:"legacy-a", name:"Existing Kindred", createdAt:1,
        adultConfirmed:true, onboardingComplete:true, companion:{name:"Kindred"},
        email:"legacy-a@example.invalid",
    });
    expect(await b.query(api.users.getUser)).toMatchObject({_id:otherId});
    expect(await b.query(api.users.getUser)).not.toHaveProperty("email");
    expect(await b.mutation(api.users.storeUser)).toBe(otherId);
    expect(await b.query(api.users.getUser)).not.toHaveProperty("email");
});

test("an authenticated account with no email can be stored without inventing an address", async () => {
    const t = setup();
    const a=t.withIdentity({subject:"no-email"});
    const id=await a.mutation(api.users.storeUser);
    expect(await a.query(api.users.getUser)).toMatchObject({_id:id,clerkId:"no-email"});
    expect(await a.query(api.users.getUser)).not.toHaveProperty("email");
    await expect(t.mutation(api.users.storeUser)).rejects.toThrow();
});

test("an existing address and a deletion-pending account are not rewritten", async () => {
    const t=setup();
    await t.run(async ctx => {
        await ctx.db.insert("users",{clerkId:"saved",createdAt:1,email:"original@example.invalid"});
        await ctx.db.insert("users",{clerkId:"pending",createdAt:1,deletionPending:true});
    });
    const kept=t.withIdentity({subject:"saved",email:"different@example.invalid"});
    await kept.mutation(api.users.storeUser);
    expect(await kept.query(api.users.getUser)).toMatchObject({email:"original@example.invalid"});
    const pending=t.withIdentity({subject:"pending",email:"pending@example.invalid"});
    await pending.mutation(api.users.storeUser);
    expect(await pending.query(api.users.getUser)).toMatchObject({deletionPending:true});
    expect(await pending.query(api.users.getUser)).not.toHaveProperty("email");
});

test("an old blank email is filled only after its owner supplies an authenticated email claim", async () => {
    const t=setup();
    const id=await t.run(ctx=>ctx.db.insert("users",{clerkId:"blank",email:"",createdAt:1}));
    const absent=t.withIdentity({subject:"blank"});
    expect(await absent.mutation(api.users.storeUser)).toBe(id);
    expect(await absent.query(api.users.getUser)).toMatchObject({email:""});
    const signed=t.withIdentity({subject:"blank",email:"blank@example.invalid"});
    expect(await signed.mutation(api.users.storeUser)).toBe(id);
    expect(await signed.query(api.users.getUser)).toMatchObject({email:"blank@example.invalid"});
});
