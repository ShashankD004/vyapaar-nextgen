'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. Customer Intelligence Profiles
    await queryInterface.createTable('customer_intelligence_profiles', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      risk_score: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false
      },
      risk_band: {
        type: Sequelize.STRING(30),
        defaultValue: 'low',
        allowNull: false
      },
      payment_delay_avg_days: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      on_time_payment_rate: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 100.00,
        allowNull: false
      },
      promise_fulfillment_rate: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 100.00,
        allowNull: false
      },
      dispute_frequency_rate: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      total_invoiced: {
        type: Sequelize.DECIMAL(18, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      total_collected: {
        type: Sequelize.DECIMAL(18, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      outstanding_balance: {
        type: Sequelize.DECIMAL(18, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(10),
        defaultValue: 'INR',
        allowNull: false
      },
      calculated_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 2. Invoice Risk Assessments
    await queryInterface.createTable('invoice_risk_assessments', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invoice_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      invoice_number: {
        type: Sequelize.STRING(50),
        allowNull: true
      },
      currency: {
        type: Sequelize.STRING(10),
        defaultValue: 'INR',
        allowNull: false
      },
      amount_outstanding: {
        type: Sequelize.DECIMAL(18, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      risk_score: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      risk_band: {
        type: Sequelize.STRING(30),
        allowNull: false
      },
      factor_scores: {
        type: Sequelize.JSON,
        allowNull: false
      },
      recommendation_summary: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      assessed_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 3. Recovery Forecasts
    await queryInterface.createTable('recovery_forecasts', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      forecast_period: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      forecast_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(10),
        defaultValue: 'INR',
        allowNull: false
      },
      actual_recovered: {
        type: Sequelize.DECIMAL(18, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      conservative_forecast: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      expected_forecast: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      optimistic_forecast: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      promised_amount: {
        type: Sequelize.DECIMAL(18, 2),
        defaultValue: 0.00,
        allowNull: false
      },
      confidence_score: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 85.00,
        allowNull: false
      },
      factors: {
        type: Sequelize.JSON,
        allowNull: true
      },
      generated_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 4. Intelligence Recommendations
    await queryInterface.createTable('intelligence_recommendations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      target_type: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      target_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      recommendation_type: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      priority: {
        type: Sequelize.STRING(20),
        defaultValue: 'medium',
        allowNull: false
      },
      rationale: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      suggested_action: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      status: {
        type: Sequelize.STRING(30),
        defaultValue: 'pending',
        allowNull: false
      },
      acted_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      acted_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 5. Copilot Conversations
    await queryInterface.createTable('copilot_conversations', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      title: {
        type: Sequelize.STRING(255),
        defaultValue: 'Cash Recovery Copilot Inquiry',
        allowNull: false
      },
      context: {
        type: Sequelize.JSON,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 6. Copilot Messages
    await queryInterface.createTable('copilot_messages', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      conversation_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      sender: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      grounded_data: {
        type: Sequelize.JSON,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 7. Intelligence Feedback
    await queryInterface.createTable('intelligence_feedback', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      target_type: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      target_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      rating: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      feedback_text: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 8. Outbox Events
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      event_type: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      routing_key: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      aggregate_id: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false
      },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: 'pending',
        allowNull: false
      },
      retry_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // 9. Processed Events (Idempotency)
    await queryInterface.createTable('processed_events', {
      event_id: {
        type: Sequelize.STRING(255),
        primaryKey: true,
        allowNull: false
      },
      consumer_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      processed_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('processed_events');
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('intelligence_feedback');
    await queryInterface.dropTable('copilot_messages');
    await queryInterface.dropTable('copilot_conversations');
    await queryInterface.dropTable('intelligence_recommendations');
    await queryInterface.dropTable('recovery_forecasts');
    await queryInterface.dropTable('invoice_risk_assessments');
    await queryInterface.dropTable('customer_intelligence_profiles');
  }
};
