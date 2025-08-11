# Prompt-VC

Prompt-VC (Prompt Version Control) is a git-style version control CLI + web UI purpose-built for rapid prompt engineering. With this content-addressed prompt store you can easily track, compare, and optimize your AI prompts with built-in A/B testing and a simple web visualizaion interface.

If you’ve ever been tuning prompts, found a good one, made it worse, and then struggled to find the best one again, you know the pain. Maybe you just scrolled your chat histroy, then tried using git, only to dig through endless file histories to recover your best prompt version. I’ve been there too and it's a pain. That’s why I built Prompt-VC: git for prompt engineering.

## What is Prompt-VC?

Prompt-VC is a content-addressed prompt store that helps you:
- **Version every prompt iteration** - Never lose a good prompt as you rapidly iterate
- **Compare versions instantly** - See exactly what changed between iterations. You don't need to wrangle with git or push code to a repo
- **A/B test variants** - Record outcomes to find the best performing prompts
- **Tag and revert** - Mark "known good" versions and roll back instantly
- **Browse visually** - Simple web UI to view all your prompts

## Why use Prompt-VC over Git or other tools?

While git is excellent for code version control, Prompt-VC is purpose-built for prompt engineering:

- **Content-addressed storage** - Prompts are stored by content hash, not file history
- **Built-in A/B testing** - Compare variants and record outcomes
- **Simple web interface** - Non-technical users can browse versions
- **Fast iteration** - Save every tweak without Git commit overhead
- **Reproducibility** - Stable IDs for referencing exact prompts in logs/configs
- **Complementary to Git** - Use both: iterate with Prompt-VC, commit winners to Git

There are other tools out there that help with prompt versioning, but they focus on visual prompt management and full AI application lifecycle management.

Prompt-VC doesn't require other integrations. It's an easy-to-use CLI + web UI. It's flexible to work with whtever toolchain you're using designed to be the best prompt version control tool.

## Quick Start

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd prompt-vc

# Install dependencies
npm install

# Build the CLI and core packages
npm run build

# Initialize a prompt store in your project
npm run cli -- init

# Start the web interface
npm run dev:web
# Open http://localhost:3000/prompts
```

## Basic Workflow

### 1. Start with a prompt
```bash
# Create your first prompt
echo "You are a helpful assistant." > my-prompt.txt

# Add it to version control
npm run cli -- add my-prompt.txt
```

### 2. Iterate and capture versions
```bash
# Edit your prompt file...
# Then save the new version
npm run cli -- add my-prompt.txt

# View the history
npm run cli -- log my-prompt.txt
```

### 3. Compare versions
```bash
# See what changed between two versions
npm run cli -- diff 33619236 b68ab533
```

### 4. Tag the best version
```bash
# Mark a version as "production-ready"
npm run cli -- tag production my-prompt.txt

# List all tags
npm run cli -- tags
```

### 5. Revert if needed
```bash
# Roll back to a previous version
npm run cli -- revert my-prompt.txt production
```

## A/B Testing

Create experiments to find the best performing prompts:

```bash
# Create two variants
cp my-prompt.txt variant-a.txt
cp my-prompt.txt variant-b.txt
# Edit both files differently

# Create an A/B test
npm run cli -- abtest:create variant-a.txt variant-b.txt
# This prints a test ID like: 33619236-b68ab533

# Record outcomes (1 = success, 0 = failure)
npm run cli -- abtest:record 33619236-b68ab533 a 1
npm run cli -- abtest:record 33619236-b68ab533 b 0
```

## CLI Commands

| Command | Description |
|---------|-------------|
| `init` | Initialize a prompt store in the current directory |
| `add <file>` | Add/update a prompt file to the store |
| `list` | List all tracked prompts |
| `show <id\|path>` | Show prompt content by ID or path |
| `diff <a> <b>` | Compare two prompts |
| `checkout <id\|path>` | Write a version to working tree |
| `log [path]` | Show change history (newest first) |
| `tag <name> <id\|path>` | Tag a prompt version |
| `tags` | List all tags |
| `revert <path> <target>` | Revert file to a version |
| `abtest:create <a> <b>` | Create A/B test between two files |
| `abtest:record <id> <variant> <outcome>` | Record A/B test outcome |

## Web Interface

Start the development server:
```bash
npm run dev:web
```

Then visit:
- **http://localhost:3000/prompts** - Browse all tracked prompts
- **http://localhost:3000/prompts/[id]** - View specific prompt content

## Project Structure

```
prompt-vc/
├── apps/
│   └── web/                 # Next.js web interface
├── packages/
│   ├── core/               # Core prompt store logic
│   └── cli/                # Command-line interface
├── .promptvc/              # Prompt store (created after init)
│   ├── objects/            # Content-addressed prompt storage
│   ├── index.json          # Current prompt mappings
│   ├── history.json        # Change history
│   ├── tags.json           # Tag mappings
│   └── abtests.json        # A/B test data
└── package.json            # Workspace configuration
```

## Development

```bash
# Build all packages
npm run build

# Start web dev server
npm run dev:web

# Run CLI commands
npm run cli -- <command>
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

