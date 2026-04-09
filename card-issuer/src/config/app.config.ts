export const appConfig = () => ({
  port: Number(process.env.PORT ?? 3000),
  databaseUrl:
    process.env.DATABASE_URL ?? 'postgres://io_user:io_pass@localhost:5432/io_cards',
  kafka: {
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    topicRequested: process.env.KAFKA_TOPIC_REQUESTED ?? 'io.card.requested.v1',
  },
});
