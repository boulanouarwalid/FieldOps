package com.dev.field.mission.infra;

import com.dev.field.mission.domain.Mission;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface MissionRepository extends JpaRepository<Mission, Long> {
    List<Mission> findByAssignedUserEmailOrderById(String email);

    @Query("""
            select m.status as status, count(m) as total
            from Mission m left join m.assignedUser technician
            where (:assignee is null or technician.email = :assignee)
            group by m.status
            """)
    List<StatusTotal> summarizeByStatus(@Param("assignee") String assignee);

    @Query("""
            select count(m)
            from Mission m left join m.assignedUser technician
            where (:assignee is null or technician.email = :assignee)
              and m.status in :statuses and m.scheduledDate < :now
            """)
    long countOverdue(@Param("assignee") String assignee, @Param("statuses") List<Mission.Status> statuses,
                      @Param("now") Instant now);

    @Query("""
            select m
            from Mission m left join m.assignedUser technician
            where (:assignee is null or technician.email = :assignee)
              and m.status in :statuses and m.scheduledDate >= :now
            order by m.scheduledDate, m.id
            """)
    List<Mission> findUpcoming(@Param("assignee") String assignee, @Param("statuses") List<Mission.Status> statuses,
                               @Param("now") Instant now, Pageable page);

    interface StatusTotal {
        Mission.Status getStatus();
        long getTotal();
    }

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select mission from Mission mission where mission.id = :id")
    Optional<Mission> findForUpdate(@Param("id") long id);
}
