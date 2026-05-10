const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");

// ===================== KONFIGURACIJA =====================
const TOKEN = "MTUwMzAwMTc0MTI4MzY4ODU4MA.Gt4CX7.wB51Ys-q-aNpgLIZrAeSpWeA9Pli-IKvdD3pU8";
const CHANNEL_ID = "1497258639940124694"; // Kao string sa navodnicima
const EMOJI = "✅";
const MAX_PLAYERS = 10;
const REACTION_TIMEOUT_MS = 5 * 60 * 1000; // 5 minuta u milisekundama
// =========================================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
});

let activeMessage = null;

client.once("ready", () => {
  console.log(`✅ Bot je spreman! Logovan kao ${client.user.tag}`);
  startScheduler();
});

// ===================== SCHEDULER =====================
function startScheduler() {
  // Provjeri svaki minut da li je xx:30
  setInterval(() => {
    const now = new Date();
    if (now.getMinutes() === 30 && now.getSeconds() < 60) {
      sendInformalSignup();
    }
  }, 60 * 1000); // svakih 60 sekundi

  console.log("⏰ Scheduler pokrenut — bot ce slati poruku svaki sat u xx:30");
}

// ===================== GLAVNA FUNKCIJA =====================
async function sendInformalSignup() {
  const channel = await client.channels.fetch(CHANNEL_ID).catch(() => null);
  if (!channel) {
    console.log("❌ Kanal nije pronađen! Provjeri CHANNEL_ID.");
    return;
  }

  // Obriši staru poruku ako postoji
  if (activeMessage) {
    await activeMessage.delete().catch(() => {});
    activeMessage = null;
  }

  const now = new Date();
  const timeStr = now.toLocaleTimeString("sr", { hour: "2-digit", minute: "2-digit" });

  const embed = new EmbedBuilder()
    .setTitle("⚽ INFORMAL LISTA")
    .setDescription(
      `**Vreme:** ${timeStr}\n\n` +
      `Reaguj sa ${EMOJI} da se prijaviš!\n` +
      `Prvih **${MAX_PLAYERS}** igrača ulaze na listu.\n\n` +
      `⏳ Prijava traje **5 minuta**.`
    )
    .setColor(0x00ff88)
    .setTimestamp()
    .setFooter({ text: "Informal Bot | Reaguj brzo!" });

  const message = await channel.send({
    content: "@everyone 🔔 **Nova informal lista je otvorena!**",
    embeds: [embed],
  });

  await message.react(EMOJI);
  activeMessage = message;

  console.log(`[${timeStr}] Poslata informal lista u #${channel.name}`);

  // Zatvori prijavu posle REACTION_TIMEOUT_MS
  setTimeout(() => closeSignup(message, channel), REACTION_TIMEOUT_MS);
}

// ===================== ZATVARANJE PRIJAVE =====================
async function closeSignup(message, channel) {
  // Osvježi poruku
  const freshMessage = await channel.messages.fetch(message.id).catch(() => null);
  if (!freshMessage) {
    activeMessage = null;
    return;
  }

  // Skupi sve koji su reagovali (bez bota)
  const reaction = freshMessage.reactions.cache.get(EMOJI);
  let players = [];

  if (reaction) {
    const users = await reaction.users.fetch();
    players = users.filter((u) => !u.bot).map((u) => u);
  }

  const finalPlayers = players.slice(0, MAX_PLAYERS);

  if (finalPlayers.length === 0) {
    await channel.send("❌ Niko se nije prijavio za informal!");
    activeMessage = null;
    return;
  }

  // Nasumično izaberi vozača
  const vozac = finalPlayers[Math.floor(Math.random() * finalPlayers.length)];

  // Napravi listu igrača
  const listaTekst = finalPlayers
    .map((p, i) => `${i + 1}. <@${p.id}>`)
    .join("\n");

  const embed = new EmbedBuilder()
    .setTitle("✅ INFORMAL LISTA — ZATVORENA")
    .addFields(
      {
        name: `👥 Igrači (${finalPlayers.length}/${MAX_PLAYERS})`,
        value: listaTekst,
      },
      {
        name: "🚗 Vozač",
        value: `**<@${vozac.id}>** je izabran kao vozač! 🎉`,
      }
    )
    .setColor(0x0099ff)
    .setFooter({ text: "Informal Bot | Srećno na terenu!" });

  await channel.send({ embeds: [embed] });
  console.log(
    `Lista zatvorena. Igrači: ${finalPlayers.map((p) => p.username).join(", ")} | Vozač: ${vozac.username}`
  );

  activeMessage = null;
}

// ===================== KOMANDE =====================
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  // !test — odmah pokreni (samo admin)
  if (message.content === "!test") {
    if (!message.member.permissions.has("Administrator")) {
      return message.reply("❌ Nemaš dozvolu!");
    }
    await message.delete().catch(() => {});
    await sendInformalSignup();
  }

  // !informal — ručno pokreni (samo admin)
  if (message.content === "!informal") {
    if (!message.member.permissions.has("Administrator")) {
      return message.reply("❌ Nemaš dozvolu!");
    }
    await message.delete().catch(() => {});
    await sendInformalSignup();
  }
});

// ===================== POKRETANJE =====================
client.login(TOKEN);
