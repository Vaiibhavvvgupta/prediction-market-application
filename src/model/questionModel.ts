import { DataTypes, Model, Optional, Sequelize } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';
import User from './user';




export enum QuestionType {
    MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
    YES_NO = 'YES_NO'
}


export enum QuestionStatus {
    DRAFT = 'draft',
    SUSPENDED = 'suspended',
    RESOLVED = 'resolved',
    OPEN = "OPEN",
    CLOSED = "CLOSED"
}

interface QuestionAttributes {
    id: number;
    userId: number;
    questionGroupId: number | null;
    categoryId: number;
    question: string;
    description: string;
    status: QuestionStatus;
    questionType: QuestionType;
    resolvedOptionId: number | null;
    resolutionSource: string | null;
    liquidity: number;
    initialLiquidity: number;
    feePercentage: number;
    endDate: Date;
    metadata: object;
    createdAt: Date;
    updatedAt: Date;
}

interface QuestionCreationAttributes extends Optional<QuestionAttributes, 'id' | 'resolvedOptionId' | 'resolutionSource' | 'status' | 'liquidity' | 'metadata' | 'createdAt' | 'updatedAt'> { }


class Question extends Model<QuestionAttributes, QuestionCreationAttributes> implements QuestionAttributes {
    public id!: number;
    public userId!: number;
    public questionGroupId!: number | null;
    public question!: string | null;
    public categoryId!: number;
    public status!: QuestionStatus;
    public description: string;
    public questionType!: QuestionType;
    public resolvedOptionId!: number | null;
    public resolutionSource: string | null;
    public liquidity: number;
    public initialLiquidity: number;
    public feePercentage: number;
    public endDate: Date;
    public metadata: object;
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;

    //   public generateAuthToken(): string {
    //     return generateAuthToken(this.id);
    //   }

    //   public generateOTP(): string {
    //     return generateOTP();
    //   }
}

Question.init({
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    userId: {
        type: DataTypes.INTEGER, allowNull: false, field: "user_id", references: { model: User, key: "id" }, onDelete: "CASCADE",
        onUpdate: "CASCADE",
    },
    questionGroupId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'event_section_id',
        onDelete: 'CASCADE', // Delete sessions when the referenced user is deleted
        onUpdate: 'CASCADE',
        references: {
            model: 'event_section',
            key: 'id'
        }
    },
    categoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'categories_id',
        onDelete: 'CASCADE', // Delete sessions when the referenced user is deleted
        onUpdate: 'CASCADE',
        references: {
            model: 'categories',
            key: 'id'
        }
    },
    question: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            len: [10, 500]
        }
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: [0, 2000]
        }
    },
    status: {
        type: DataTypes.ENUM(...Object.values(QuestionStatus)),
        defaultValue: QuestionStatus.DRAFT,
    },
    questionType: {
        type: DataTypes.ENUM(...Object.values(QuestionType)),
        allowNull: false,
    },
    resolvedOptionId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    resolutionSource: {
        type: DataTypes.STRING,
        allowNull: true,
        field: 'resolution_source'
    },
    liquidity: {
        type: DataTypes.DECIMAL(20, 8),
        defaultValue: 0,
    },
    initialLiquidity: {
        type: DataTypes.DECIMAL(20, 8),
        allowNull: false,
        field: 'initial_liquidity'
    },
    feePercentage: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 2.0,
        field: 'fee_percentage'
    },
    endDate: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'end_date'
    },
    metadata: {
        type: DataTypes.JSON,
        defaultValue: {},
    },
    createdAt: {
        type: DataTypes.DATE,
        field: 'created_at',
        defaultValue: DataTypes.NOW,
    },
    updatedAt: {
        type: DataTypes.DATE,
        field: 'updated_at',
        defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'questions',
    sequelize,
    indexes: [
        {
            fields: ['user_id']
        },
        {
            fields: ['event_section_id']
        },
        {
            fields: ['categories_id']
        },
        {
            fields: ['status']
        },
        {
            fields: ['end_date']
        }
    ]
});



export default Question;