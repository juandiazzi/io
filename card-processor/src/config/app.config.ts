export const appConfig = () => ({
  port: Number(process.env.PORT ?? 3001),
  databaseUrl:
    process.env.DATABASE_URL ?? 'postgres://io_user:io_pass@localhost:5432/io_cards',
  kafka: {
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    groupId: process.env.KAFKA_GROUP_ID ?? 'card-processor-group',
    topicRequested: process.env.KAFKA_TOPIC_REQUESTED ?? 'io.card.requested.v1',
    topicIssued: process.env.KAFKA_TOPIC_ISSUED ?? 'io.cards.issued.v1',
    topicDlq: process.env.KAFKA_TOPIC_DLQ ?? 'io.card.requested.v1.dlq',
  },
});
