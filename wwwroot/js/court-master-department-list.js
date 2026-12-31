// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblDepartment').DataTable({

                dom: 'lBfrtip',
                responsive: true,
                autoWidth: false,
                pageLength: 10,
                lengthMenu: [
                    [10, 25, 50, 100],
                    [10, 25, 50, 100]
                ],
                paging: true,
                searching: true,
                ordering: true,
                info: true,

                columnDefs: [
                    { responsivePriority: 1, targets: 9 },
                    { responsivePriority: 2, targets: 0 }
                ],

                buttons: [
                    { extend: 'print', title: 'Department Master' },
                    { extend: 'excelHtml5', title: 'Department Master' }
                ]
            });

        });

        $("#btnPrint").click(function() {
            window.print();
        });

        $("#btnExcel").click(function() {
            let table = document.getElementById("tblDepartment");
            let html = table.outerHTML;
            let url = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            let a = document.createElement('a');
            a.href = url;
            a.download = 'DepartmentMaster.xls';
            a.click();
        });

        var departmentModal = new bootstrap.Modal(
            document.getElementById('departmentModal')
        );

        // ── Add Department ─────────────────────────────────────
        $("#btnAddDepartment").click(function() {
            $("#DepartmentId").val('');
            $("#DepartmentName").val('');
            $("#DepartmentNameHindi").val('');
            $("#CourtCode").val('');
            $("#Title").val('');
            $("#Description").val('');
            $("#errDepartmentName").text('');
            $("#errCourtCode").text('');
            $("#IsActive").prop("checked", true);
            departmentModal.show();
        });

        // ── Edit Department ─────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetDepartment',
                type: 'GET',
                data: { id: id },
                success: function(data) {

                    if (!data) {
                        GCMS.alert("No data returned from server");
                        return;
                    }

                    $("#DepartmentId").val(data.departmentId);
                    $("#DepartmentName").val(data.departmentName);
                    $("#DepartmentNameHindi").val(data.departmentNameHindi);
                    $("#CourtCode").val(data.courtCode);
                    $("#Title").val(data.title);
                    $("#Description").val(data.description);
                    $("#IsActive").prop("checked", data.isActive === "T");
                    $("#errDepartmentName").text('');
                    $("#errCourtCode").text('');
                    departmentModal.show();
                },
                error: function() {
                    GCMS.alert("Failed to load record");
                }
            });
        });

        // ── Save Department ─────────────────────────────────────
        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errDepartmentName").text('');
            $("#errCourtCode").text('');

            if ($("#DepartmentName").val().trim() === "") {
                $("#errDepartmentName").text("Department Name is required");
                isValid = false;
            }

            if ($("#CourtCode").val().trim() === "") {
                $("#errCourtCode").text("Court Code is required");
                isValid = false;
            }

            if (!isValid) return;

            $.ajax({
                url: '/CourtMaster/SaveDepartment',
                type: 'POST',
                headers: { RequestVerificationToken: token },
                data: {
                    DepartmentId: $("#DepartmentId").val(),
                    DepartmentName: $("#DepartmentName").val(),
                    DepartmentNameHindi: $("#DepartmentNameHindi").val(),
                    CourtCode: $("#CourtCode").val(),
                    Title: $("#Title").val(),
                    Description: $("#Description").val(),
                    IsActive: $("#IsActive").is(":checked") ? "T" : "F"
                },
                success: function(r) {
                    if (r.success) {
                        departmentModal.hide();
                        location.reload();
                    } else {
                        GCMS.alert(r.message);
                    }
                },
                error: function() {
                    GCMS.alert("Save Failed");
                }
            });
        });

        // ── Delete Department ────────────────────────────────────
        $(document).on("click", ".delete", function() {
            var id = $(this).data("id");

            GCMS.confirm("Are you sure want to delete?", function() {
                $.ajax({
                    url: '/CourtMaster/DeleteDepartment',
                    type: 'POST',
                    data: { id: id },
                    success: function(r) {
                        if (r.success) {
                            location.reload();
                        }
                    },
                    error: function() {
                        GCMS.alert("Delete Failed");
                    }
                });
            });
        });

    