package com.eventora.registration;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.UUID;

@Entity
@Table(name = "registration_answers")
public class RegistrationAnswer {

    public record StoredValue(Object value) {
    }

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "registration_id", nullable = false)
    private Registration registration;

    @Column(name = "field_key", nullable = false, length = 80)
    private String fieldKey;

    @Column(name = "field_label_snapshot", nullable = false, length = 150)
    private String fieldLabelSnapshot;

    @Column(name = "field_type", nullable = false, length = 30)
    private String fieldType;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "answer_value", nullable = false, columnDefinition = "jsonb")
    private StoredValue answerValue;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
    }

    public Object getValue() {
        return answerValue != null ? answerValue.value() : null;
    }

    public void setValue(Object value) {
        this.answerValue = new StoredValue(value);
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public Registration getRegistration() { return registration; }
    public void setRegistration(Registration registration) { this.registration = registration; }
    public String getFieldKey() { return fieldKey; }
    public void setFieldKey(String fieldKey) { this.fieldKey = fieldKey; }
    public String getFieldLabelSnapshot() { return fieldLabelSnapshot; }
    public void setFieldLabelSnapshot(String fieldLabelSnapshot) { this.fieldLabelSnapshot = fieldLabelSnapshot; }
    public String getFieldType() { return fieldType; }
    public void setFieldType(String fieldType) { this.fieldType = fieldType; }
    public StoredValue getAnswerValue() { return answerValue; }
    public void setAnswerValue(StoredValue answerValue) { this.answerValue = answerValue; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
