# WhatsApp Webhook Server

A Next.js application designed specifically for handling WhatsApp Business API webhooks with TypeScript support and serverless functions.

## Features

- **Webhook Verification**: Automatic webhook verification for WhatsApp setup
- **Message Processing**: Handle all WhatsApp message types (text, image, audio, video, documents, location, contacts)
- **Signature Verification**: Secure webhook signature validation using HMAC-SHA256
- **TypeScript Support**: Full type definitions for WhatsApp webhook payloads
- **API Routes**: Clean separation of concerns with dedicated API endpoints
- **Real-time Dashboard**: Web interface to monitor webhook status and activity
- **Serverless Ready**: Optimized for deployment on Vercel, Netlify, or similar platforms

## API Endpoints

### Webhook Endpoints

- `GET /api/webhook` - Webhook verification endpoint for WhatsApp setup
- `POST /api/webhook` - Main webhook endpoint for receiving WhatsApp messages

### Monitoring Endpoints

- `GET /api/health` - Health check endpoint
- `GET /api/status` - Server status and statistics

## Quick Start

1. **Clone and Install**

   ```bash
   git clone <your-repo>
   cd whatsapp-webhooks
   npm install
   ```

2. **Environment Setup**

   ```bash
   cp .env.example .env.local
   ```

3. **Configure Environment Variables**
   Edit `.env.local`:

   ```env
   WHATSAPP_VERIFY_TOKEN=your_verify_token_here
   WHATSAPP_WEBHOOK_SECRET=your_webhook_secret_here
   WHATSAPP_ACCESS_TOKEN=your_access_token_here
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
   ```

4. **Start Development Server**

   ```bash
   npm run dev
   ```

5. **Open Dashboard**
   Visit [http://localhost:3000](http://localhost:3000) to view the webhook dashboard

## WhatsApp Configuration

### 1. Webhook Verification

Set your webhook URL in the WhatsApp Business API configuration:

- **Webhook URL**: `https://your-domain.com/api/webhook`
- **Verify Token**: Use the same value as `WHATSAPP_VERIFY_TOKEN`

### 2. Webhook Subscription

Subscribe to the following webhook fields:

- `messages` - For receiving messages
- `message_deliveries` - For delivery status updates

## Message Handling

The webhook automatically processes different message types:

- **Text Messages**: `message.text.body`
- **Media Messages**: Images, audio, video, documents with metadata
- **Location Messages**: Latitude, longitude, name, address
- **Contact Messages**: Shared contact information
- **Interactive Messages**: Button clicks, list selections

### Custom Message Processing

Add your custom logic in `/src/app/api/webhook/route.ts`:

```typescript
function handleTextMessage(message: WhatsAppMessage) {
  const text = message.text?.body;

  // Add your custom text processing logic here
  if (text?.toLowerCase().includes("hello")) {
    // Send automated response
    sendWhatsAppMessage(message.from, "Hello! How can I help you?");
  }
}
```

## Deployment

### Vercel

```bash
npm install -g vercel
vercel --prod
```

### Docker

```bash
docker build -t whatsapp-webhook .
docker run -p 3000:3000 whatsapp-webhook
```

### Environment Variables for Production

Set these in your deployment platform:

- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_WEBHOOK_SECRET`
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── webhook/         # Main webhook handler
│   │   ├── health/          # Health check endpoint
│   │   └── status/          # Status monitoring
│   ├── page.tsx             # Dashboard UI
│   └── layout.tsx           # App layout
├── types/
│   └── whatsapp.ts          # WhatsApp API type definitions
└── utils/
    └── webhook-helpers.ts   # Utility functions
```

## Security

- **Signature Verification**: All webhook requests are verified using HMAC-SHA256
- **Environment Variables**: Sensitive data stored in environment variables
- **Input Sanitization**: All user inputs are sanitized before processing
- **Rate Limiting**: Consider implementing rate limiting for production

## Monitoring

The dashboard at `/` provides:

- Real-time server status
- Total webhook requests received
- Last request timestamp
- Configuration validation
- Environment status

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Adding New Message Handlers

1. Create handler function in `/src/app/api/webhook/route.ts`
2. Add message type to the switch statement in `processWhatsAppMessage`
3. Update types in `/src/types/whatsapp.ts` if needed

## Troubleshooting

### Common Issues

1. **Webhook Verification Failed**

   - Check `WHATSAPP_VERIFY_TOKEN` matches WhatsApp configuration
   - Ensure webhook URL is publicly accessible

2. **Signature Verification Failed**

   - Verify `WHATSAPP_WEBHOOK_SECRET` is correct
   - Check webhook secret in WhatsApp Business API settings

3. **Messages Not Received**
   - Confirm webhook subscription includes 'messages' field
   - Check server logs for errors
   - Verify phone number permissions

### Debugging

Enable detailed logging by checking the console output or implement custom logging:

```typescript
import { logWebhookData } from "web/utils/webhook-helpers";

logWebhookData("Debug message", "info");
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details
