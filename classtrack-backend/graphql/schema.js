const { buildSchema } = require('graphql');
const Subject = require('../models/Subject');

const schema = buildSchema(`
  type Subject {
    id: ID!
    name: String!
    code: String!
    teacher: String
    classType: String
    semester: String
    totalClasses: Int!
    attendedClasses: Int!
    targetPercentage: Int!
    percentage: Float!
    belowTarget: Boolean!
    safeSkips: Int!
    needToAttend: Int!
  }

  type Dashboard {
    totalSubjects: Int!
    totalClasses: Int!
    attendedClasses: Int!
    overallPercentage: Float!
    lowCount: Int!
    subjects: [Subject!]!
  }

  type Query {
    dashboard: Dashboard!
    subject(id: ID!): Subject
  }

  type Mutation {
    updateTarget(id: ID!, targetPercentage: Int!): Subject
  }
`);

const round1 = (n) => Math.round(n * 10) / 10;

const toGql = (s) => {
  const total = s.totalClasses || 0;
  const attended = s.attendedClasses || 0;
  const target = s.targetPercentage || 75;

  const percentage = total > 0 ? (attended / total) * 100 : 0;
  const belowTarget = total > 0 && percentage < target;

  // How many classes can still be missed while staying at or above target
  const safeSkips = Math.max(0, Math.floor((attended * 100) / target - total));

  // How many consecutive classes must be attended to reach the target
  const needToAttend =
    belowTarget && target < 100
      ? Math.max(0, Math.ceil((target * total - 100 * attended) / (100 - target)))
      : 0;

  return {
    id: String(s._id),
    name: s.name,
    code: s.code,
    teacher: s.teacher || '',
    classType: s.classType || '',
    semester: s.semester || '',
    totalClasses: total,
    attendedClasses: attended,
    targetPercentage: target,
    percentage: round1(percentage),
    belowTarget,
    safeSkips,
    needToAttend,
  };
};

const root = {
  dashboard: async (_args, ctx) => {
    const docs = await Subject.find({ userId: ctx.user._id });
    const subjects = docs.map(toGql);

    const totalClasses = subjects.reduce((a, s) => a + s.totalClasses, 0);
    const attendedClasses = subjects.reduce((a, s) => a + s.attendedClasses, 0);

    return {
      totalSubjects: subjects.length,
      totalClasses,
      attendedClasses,
      overallPercentage: totalClasses > 0 ? round1((attendedClasses / totalClasses) * 100) : 0,
      lowCount: subjects.filter((s) => s.belowTarget).length,
      subjects,
    };
  },

  subject: async ({ id }, ctx) => {
    const s = await Subject.findOne({ _id: id, userId: ctx.user._id });
    return s ? toGql(s) : null;
  },

  updateTarget: async ({ id, targetPercentage }, ctx) => {
    if (targetPercentage < 1 || targetPercentage > 100) {
      throw new Error('Target must be between 1 and 100');
    }
    const s = await Subject.findOneAndUpdate(
      { _id: id, userId: ctx.user._id },
      { targetPercentage },
      { returnDocument: 'after' }
    );
    return s ? toGql(s) : null;
  },
};

module.exports = { schema, root };