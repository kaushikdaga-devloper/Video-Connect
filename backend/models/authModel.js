const userModel = {
  name: "User",
  orm: "Prisma",
  database: "PostgreSQL / Supabase",
  description: "Relational auth model for the Supabase/Postgres database.",
  fields: {
    id: "String @id @default(uuid())",
    username: "String @unique",
    email: "String @unique",
    password: "String",
    createdAt: "DateTime @default(now())",
    updatedAt: "DateTime @updatedAt",
  },
  relations: [
    {
      name: "meetings",
      type: "Meeting[]",
      relation: "A user can host many meetings",
    },
  ],
};

module.exports = userModel;