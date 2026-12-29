/**
 * What the diagrams typed inside the posts show, for anyone who can't see them. The posts stay as
 * they are: each diagram is known by some words that are only in it.
 */
const figures: { has: string; says: string }[] = [
  {
    has: 'Traditional (Request/Response)',
    says: 'Two ways to handle an order. Request and response: the order service calls the inventory service and waits, and the inventory service calls the shipping service and waits. Event-driven: the order service sends one OrderCreated event to an event bus, and the inventory, shipping and analytics services each receive it from there.',
  },
  {
    has: 'Commands (writes)',
    says: 'Writes and reads are kept apart. Commands go to a write model. It sends events to a read model, made of projections, and queries read from that.',
  },
  {
    has: '│ API Gateway│',
    says: 'An API gateway calls the order service, which sends events to EventBridge. EventBridge passes them to the inventory, notification and analytics services. The inventory service stores its data in DynamoDB.',
  },
  {
    has: 'Developer Portal',
    says: 'Clients call an API gateway with streaming and MCP, which also has an auto-generated developer portal. The gateway calls three kinds of Lambda: durable functions for workflows, managed instances for machine learning on GPUs, and standard functions for fast APIs. All three use DynamoDB, in several regions with strong consistency, and its data reaches Redshift for analytics with no ETL step.',
  },
  {
    has: 'INDEXING PIPELINE',
    says: 'Two pipelines. Indexing: documents are split into chunks, with metadata taken out of them, then turned into embeddings by an embedding model and stored in a vector database. Query: the query is turned into an embedding, a vector search finds the top results, reranking filters them, and the model writes a response from that context.',
  },
  {
    has: 'Titan Embeddings',
    says: 'Documents in S3 are chunked automatically, embedded with Titan and stored in OpenSearch Serverless. A query retrieves from there, and Claude writes the response.',
  },
];

export const figureSays = (text: string) => figures.find(({ has }) => text.includes(has))?.says;
