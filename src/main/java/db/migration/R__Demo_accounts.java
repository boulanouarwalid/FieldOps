package db.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.sql.Connection;
import java.sql.SQLException;

public class R__Demo_accounts extends BaseJavaMigration {
    @Override
    public Integer getChecksum() {
        return 2;
    }

    @Override
    public void migrate(Context context) throws SQLException {
        Connection connection = context.getConnection();
        seed(connection, "Demo Administrator", "admin@fieldops.test", "ADMIN", "$2a$10$rUAlY1tFLsUYBV7j0P3fkujvBZ0ZZhtgQGoUMSWXlb05jHxb3eOQ6");
        seed(connection, "Demo Supervisor", "supervisor@fieldops.test", "SUPERVISOR", "$2a$10$eCxFp8GhU2dfSqaV213L4u4bHryMRufQ4z/BHl6gta4abo3G1mYa6");
        seed(connection, "Demo Technician", "technician@fieldops.test", "TECHNICIAN", "$2a$10$FJ.yUPW3DKCOOWFxL0XzG.fLVtO/wYhswk18UtK/1jsDeg6kNTMpW");
    }

    private void seed(Connection connection, String name, String email, String role, String hash) throws SQLException {
        // Bring accounts created by the original demo migration to the shared development credentials.
        try (var update = connection.prepareStatement(
                "UPDATE users SET password = ? WHERE email = ? AND full_name = ? AND role = ?")) {
            update.setString(1, hash);
            update.setString(2, email);
            update.setString(3, name);
            update.setString(4, role);
            update.executeUpdate();
        }
        try (var insert = connection.prepareStatement("""
                INSERT INTO users (full_name, email, password, role, created_at)
                SELECT ?, ?, ?, ?, CURRENT_TIMESTAMP
                WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = ?)
                """)) {
            insert.setString(1, name);
            insert.setString(2, email);
            insert.setString(3, hash);
            insert.setString(4, role);
            insert.setString(5, email);
            insert.executeUpdate();
        }
    }
}
