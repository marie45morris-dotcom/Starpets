const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const axios = require('axios');
const cheerio = require('cheerio');

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

// 🔹 Slash command
const commands = [
  new SlashCommandBuilder()
    .setName('pets')
    .setDescription('Get latest StarPets price')
    .addStringOption(option =>
      option
        .setName('name')
        .setDescription('Pet name')
        .setRequired(true)
    )
    .toJSON(),
];

// 🔹 Register slash command
const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commands }
    );
    console.log('Slash commands registered');
  } catch (error) {
    console.error(error);
  }
})();

// 🔹 Scrape StarPets
async function getPetPrice(petName) {
  const url = 'https://starpets.gg/adopt-me/';
  const { data } = await axios.get(url);
  const $ = cheerio.load(data);

  let price = null;

  $('.pet-card').each((_, el) => {
    const name = $(el).find('.pet-name').text().trim().toLowerCase();
    if (name === petName.toLowerCase()) {
      price = $(el).find('.pet-price').text().trim();
    }
  });

  return price;
}

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'pets') {
    const pet = interaction.options.getString('name');

    await interaction.deferReply();

    try {
      const price = await getPetPrice(pet);

      if (!price) {
        return interaction.editReply(`❌ No price found for **${pet}**`);
      }

      interaction.editReply(`💰 **${pet}** price: **${price}**`);
    } catch (err) {
      interaction.editReply('⚠️ Error fetching price');
    }
  }
});

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.login(process.env.BOT_TOKEN);
